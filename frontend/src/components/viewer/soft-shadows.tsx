"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { DepthTexture, HalfFloatType, Matrix4, NoBlending, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

/** How much of the space around each point is filled, from the depth image (McGuire et al. 2012, "Scalable Ambient Obscurance"). */
const OCCLUSION = /* glsl */ `
#define SAMPLES 14
uniform sampler2D tDepth;
uniform mat4 uUnproject;
uniform vec2 uSize;
uniform mat4 uProject;
varying vec2 vUv;
vec3 place(vec2 uv) {
  vec4 p = uUnproject * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
void main() {
  if (texture2D(tDepth, vUv).x == 1.0) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }
  vec3 p = place(vUv);
  vec2 px = 1.0 / uSize;
  // The nearer neighbour on each axis, so the normal is not taken across an edge.
  vec3 l = p - place(vUv - vec2(px.x, 0.0)), r = place(vUv + vec2(px.x, 0.0)) - p;
  vec3 d = p - place(vUv - vec2(0.0, px.y)), u = place(vUv + vec2(0.0, px.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
  float reach = 0.022 * -p.z; // the same size on the screen near and far
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float sum = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float a = (float(i) + 0.5) / float(SAMPLES), t = a * 6.2831853 * 5.0 + turn;
    vec3 v = place(vUv + a * vec2(cos(t), sin(t)) * reach * 0.5 * uProject[1][1] / -p.z * vec2(uSize.y / uSize.x, 1.0)) - p;
    float vv = dot(v, v), f = max(reach * reach - vv, 0.0);
    sum += f * f * f * max((dot(v, n) - 0.0008 * -p.z) / (vv + 1e-7), 0.0);
  }
  float open = max(0.0, 1.0 - sum * 6.0 * reach / (pow(reach, 6.0) * float(SAMPLES)) );
  gl_FragColor = vec4(open, -p.z / 60.0, 0.0, 1.0);
}`;

/** Smooths the shadow without crossing edges, darkens the image with it, then applies the screen's colours. */
const FINISH = /* glsl */ `
uniform sampler2D tImage;
uniform sampler2D tShade;
uniform vec2 uSize;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tImage, vUv);
  float alpha = gl_FragColor.a;
  vec2 here = texture2D(tShade, vUv).xy;
  float sum = 0.0, weight = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 s = texture2D(tShade, vUv + (vec2(x, y) + 0.5) / uSize).xy;
    float w = max(0.0, 1.0 - abs(s.y - here.y) / (here.y * 0.01 + 1e-6)) + 1e-4;
    sum += s.x * w;
    weight += w;
  }
  gl_FragColor.rgb *= mix(0.12, 1.0, sum / weight) / max(alpha, 1e-4);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= alpha;
}`;

const pass = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
  new FullScreenQuad(new ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending: NoBlending, depthTest: false, depthWrite: false }));

/** Draws the scene with soft shadows where parts are close to each other. It takes over the canvas's own rendering. */
export function SoftShadows() {
  const { image, shade, occlusion, finish, size } = useMemo(() => {
    const size = new Vector2(1, 1);
    const image = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(1, 1) });
    const shade = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    return {
      size, image, shade,
      occlusion: pass(OCCLUSION, { tDepth: { value: image.depthTexture }, uUnproject: { value: new Matrix4() }, uSize: { value: size }, uProject: { value: new Matrix4() } }),
      finish: pass(FINISH, { tImage: { value: image.texture }, tShade: { value: shade.texture }, uSize: { value: size } }),
    };
  }, []);
  useEffect(() => () => {
    for (const target of [image, shade]) target.dispose();
    for (const quad of [occlusion, finish]) { quad.material.dispose(); quad.dispose(); }
  }, [image, shade, occlusion, finish]);

  useFrame(({ gl, scene, camera }) => {
    gl.getDrawingBufferSize(size);
    image.setSize(size.x, size.y);
    shade.setSize(size.x, size.y);
    gl.setRenderTarget(image);
    gl.render(scene, camera);
    const { uniforms } = occlusion.material as ShaderMaterial;
    uniforms.uUnproject.value.copy(camera.projectionMatrixInverse);
    uniforms.uProject.value.copy(camera.projectionMatrix);
    gl.setRenderTarget(shade);
    occlusion.render(gl);
    gl.setRenderTarget(null);
    finish.render(gl);
  }, 1);
  return null;
}
