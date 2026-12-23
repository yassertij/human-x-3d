"use client";

import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import gsap from "gsap";
import { Box3, MathUtils, PerspectiveCamera, Raycaster, Sphere, Spherical, Vector3, type Mesh, type Object3D } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { getStructure, MODELS, type ModelId } from "@/lib/anatomy/registry";
import { useSelection, type ViewDirection } from "@/lib/anatomy/selection-store";

// The models face +z, so the patient's left is +x.
const DIRECTIONS: Record<ViewDirection, [number, number, number]> = {
  front: [0, 0, 1],
  back: [0, 0, -1],
  left: [1, 0, 0],
  right: [-1, 0, 0],
  top: [0, 1, 0.001], // a little to the front, so the front is below on the screen
};

/** The side a bone must be seen from to face a point of its surface: the mean direction of the surface around it. */
function facingSide(bone: Mesh, point: Vector3, reach: number) {
  const { position, normal } = bone.geometry.attributes, at = new Vector3(), sum = new Vector3();
  const around = Array.from({ length: position.count }, (_, i) => ({ i, distance: at.fromBufferAttribute(position, i).applyMatrix4(bone.matrixWorld).distanceTo(point) }))
    .filter((v) => v.distance < reach).sort((a, b) => a.distance - b.distance);
  // The nearest vertex comes first. Those that face away from it are on the other side of a thin bone.
  for (const { i } of around) if (sum.dot(at.fromBufferAttribute(normal, i)) >= 0) sum.add(at);
  return around.length ? sum.normalize() : null;
}

/** The side around the body from which most of a part can be seen past the others. Close calls go to the front. */
function clearestSide(scene: Object3D, part: Mesh) {
  const { position, normal } = part.geometry.attributes, step = Math.ceil(position.count / 40);
  const samples = Array.from({ length: Math.floor(position.count / step) }, (_, i) => [
    new Vector3().fromBufferAttribute(position, i * step).applyMatrix4(part.matrixWorld), new Vector3().fromBufferAttribute(normal, i * step).transformDirection(part.matrixWorld),
  ]);
  const raycaster = Object.assign(new Raycaster(), { firstHitOnly: true });
  const sides = Array.from({ length: 8 }, (_, i) => {
    const side = new Vector3(Math.sin((i * Math.PI) / 4), 0, Math.cos((i * Math.PI) / 4));
    const seen = samples.filter(([at, way]) => {
      if (way.dot(side) < 0.2) return false;
      raycaster.set(at.clone().addScaledVector(side, 0.002), side);
      return !raycaster.intersectObject(scene).some((hit) => hit.object !== part);
    });
    return { side, seen: seen.length * (i ? 1 : 1.2) };
  });
  const best = sides.reduce((a, b) => (b.seen > a.seen ? b : a));
  return best.seen ? best.side : null; // nothing can be seen of a deep part: any side is as good
}

export function CameraRig({ model }: { model: ModelId }) {
  const { scene } = useGLTF(MODELS[model].path, false);
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const request = useSelection((s) => s.camera);
  const turning = useSelection((s) => s.turning);
  const handled = useRef<typeof request | null>(null);
  const flight = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || handled.current === request) return;
    const first = handled.current === null;
    handled.current = request;

    scene.updateWorldMatrix(true, true);
    const box = new Box3();
    if (request.space) box.copy(request.space.box); // already turned towards the eye
    else if (request.group) scene.traverse((o) => getStructure(o.name)?.group === request.group && box.expandByObject(o));
    else if (request.target) {
      const object = scene.getObjectByName(request.target);
      if (object) box.setFromObject(object);
    } else scene.traverse((o) => (o as Mesh).isMesh && o.layers.isEnabled(0) && box.expandByObject(o));
    if (box.isEmpty()) return;
    const { center, radius: size } = box.getBoundingSphere(new Sphere());
    const facing = request.point && request.target && facingSide(scene.getObjectByName(request.target) as Mesh, center.fromArray(request.point), size * 0.1);
    const whole = new Box3().setFromObject(scene).getBoundingSphere(new Sphere()).radius;

    const clear = request.clearest && request.target && clearestSide(scene, scene.getObjectByName(request.target) as Mesh);
    const direction = facing ? facing : clear ? clear : request.space
      ? new Vector3().setFromSphericalCoords(1, 1.45, request.space.angle)
      : request.direction
      ? new Vector3(...DIRECTIONS[request.direction])
      : camera.position.clone().sub(orbit.target).normalize();
    // Keep some surroundings in frame, so a tiny structure is still recognisable in context.
    const framed = facing ? Math.max(size * 0.7, whole * 0.02) : request.target ? Math.max(size * 1.8, whole * 0.06) : size;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    let distance = framed / Math.sin(Math.atan(tan * Math.min(1, aspect)));
    if (request.space) {
      center.applyAxisAngle(camera.up, request.space.angle);
      const { x, y, z } = box.getSize(new Vector3());
      distance = z / 2 + (Math.max(y, x / aspect) * 0.55) / tan; // a tenth of room around it
    }
    if (request.direction === "top" && !request.target) {
      const { x, y, z } = box.getSize(new Vector3());
      distance = y / 2 + (Math.max(z, x / aspect) * 0.55) / tan; // the height of the body does not count from above
    }
    // Turning around the target, instead of going straight, keeps the camera out of the body between front and back.
    const { theta, phi, radius } = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    const to = new Spherical().setFromVector3(direction);
    if (facing) to.phi = MathUtils.clamp(to.phi, 0.5, Math.PI - 0.5); // from straight above, one no longer knows where the front is
    const turn = MathUtils.euclideanModulo(to.theta - theta + Math.PI, 2 * Math.PI) - Math.PI;
    const now = { x: orbit.target.x, y: orbit.target.y, z: orbit.target.z, theta, phi, distance: radius };

    const onUpdate = () => {
      orbit.target.set(now.x, now.y, now.z);
      camera.position.setFromSphericalCoords(now.distance, now.phi, now.theta).add(orbit.target);
      orbit.update();
      invalidate();
    };
    const still = first || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    flight.current?.kill();
    flight.current = gsap.to(now, {
      x: center.x, y: center.y, z: center.z, theta: theta + turn, phi: to.phi, distance,
      duration: still ? 0 : 0.9, ease: "power2.inOut", onUpdate,
    });
  }, [request, scene, camera, aspect, invalidate]);

  // Taking hold of the scene cancels a running transition.
  const stop = () => flight.current?.kill();
  return <OrbitControls ref={controls} makeDefault onStart={stop} autoRotate={turning} autoRotateSpeed={1.5} />;
}
