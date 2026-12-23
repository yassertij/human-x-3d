import { Color, MeshStandardMaterial, Quaternion, Vector3, Vector4, type BufferGeometry } from "three";
import type { Tissue } from "@/data/tissues";

/** Size of the grain in metres, its contrast, its relief in metres, and how matt the surface is. */
const GRAIN: Record<Tissue, [size: number, contrast: number, relief: number, roughness: number]> = {
  muscle: [0.0036, 0.42, 0.0009, 0.46],
  fibrous: [0.003, 0.16, 0.0005, 0.42],
  bone: [0.006, 0.16, 0.0003, 0.62],
  cartilage: [0.012, 0.05, 0, 0.32],
  vessel: [0.006, 0.12, 0.0001, 0.38],
  nerve: [0.004, 0.12, 0.0002, 0.5],
  organ: [0.007, 0.2, 0.0005, 0.4],
  skin: [0.004, 0.08, 0.0002, 0.58],
  clear: [0.01, 0, 0, 0.05],
};
/** The share of its real depth that a filled cut keeps. */
export const CAP_DEPTH = 0.02;
/** Whether cuts are filled. One value for every material. */
export const cutFill = { value: true };
/** How far a movement is between the two moments around it, from 0 to 1. One value for every muscle. */
export const between = { value: 0 };
/** How far each chamber of the heart has emptied: right atrium, right ventricle, left atrium, left ventricle. */
export const beating = { value: new Vector4() };
/** How open the valves of the heart are, 0 to 1: tricuspid, pulmonary, mitral, aortic. */
export const valves = { value: new Vector4() };
/** 1 to draw every part as on an X-ray. */
export const xray = { value: 0 };
/** The scale used by scripts/fibres.mjs. */
const FIBRE_BOX = 0.3;

const NOISE = /* glsl */ `
varying vec3 vPlace;
varying vec2 vDepth;
uniform vec3 uGrain;
uniform vec3 uPale;
uniform bool uFill;
uniform float uXray;
#ifdef FIBRES
varying vec4 vFibre;
#endif
float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(1.0, 0.0);
  return mix(
    mix(mix(hash(i), hash(i + e.xyy), f.x), mix(hash(i + e.yxy), hash(i + e.xxy), f.x), f.y),
    mix(mix(hash(i + e.yyx), hash(i + e.xyx), f.x), mix(hash(i + e.yxx), hash(i + e.xxx), f.x), f.y), f.z);
}
// Three sizes of grain. Each fades out before it is smaller than a pixel, or it would shimmer.
float grain(vec3 p, float pixel) {
  float sum = 0.0, weight = 0.5, size = uGrain.x;
  for (int i = 0; i < 3; i++) {
    sum += weight * mix(0.5, noise(p / size + 100.0), 1.0 - smoothstep(0.25, 0.7, pixel / size));
    size *= 0.42;
    weight *= 0.6;
  }
  return sum / 0.98;
}
`;
/** During a movement a bone turns as a whole, and a muscle passes through the shapes computed by soft-body.ts, on a smooth curve (Catmull-Rom). */
const MOVE = /* glsl */ `
#ifdef RIGID
uniform vec4 uTurn;
uniform vec3 uShift;
vec3 turned(vec3 v) { return v + 2.0 * cross(uTurn.xyz, cross(uTurn.xyz, v) + uTurn.w * v); }
#endif
#ifdef FLESH
uniform float uBetween;
attribute vec3 fleshA, fleshB, fleshC, fleshD, wayB, wayC;
#endif
#ifdef BEAT
uniform vec4 uBeating;
attribute vec3 pullA, pullB, pullC, pullD;
#endif
#ifdef LEAF
uniform vec4 uValves;
attribute vec3 swing;
#endif
`;
const PROJECT = /* glsl */ `
#if defined(RIGID) || defined(FLESH)
  #ifdef RIGID
    vec3 movedPlace = turned(vPlace) + uShift, movedNormal = turned(mat3(modelMatrix) * objectNormal);
  #else
    float s = uBetween;
    vec3 movedPlace = 0.5 * (2.0 * fleshB + s * (fleshC - fleshA + s * (2.0 * fleshA - 5.0 * fleshB + 4.0 * fleshC - fleshD + s * (3.0 * (fleshB - fleshC) + fleshD - fleshA))));
    vec3 movedNormal = mix(wayB, wayC, s);
  #endif
  vNormal = normalize(mat3(viewMatrix) * movedNormal);
  vec4 mvPosition = viewMatrix * vec4(movedPlace, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#elif defined(BEAT)
  vec3 beatPlace = vPlace + mat4x3(pullA, pullB, pullC, pullD) * uBeating;
  #ifdef LEAF
    beatPlace += swing * uValves[LEAF];
  #endif
  vec4 mvPosition = viewMatrix * vec4(beatPlace, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#else
  #include <project_vertex>
#endif
`;
const COLOUR = /* glsl */ `
#include <color_fragment>
float pixel = length(fwidth(vPlace));
vec3 grainPlace = vPlace;
float tendon = 0.0;
#ifdef FIBRES
  grainPlace = vFibre.xyz * ${FIBRE_BOX.toFixed(1)}; // the same all along a fibre
  pixel = max(pixel, length(fwidth(grainPlace)));
  tendon = clamp(vFibre.w, 0.0, 1.0);
#endif
bool filled = false;
#if NUM_CLIPPING_PLANES > 0
  // Behind a cut one looks at the inside of the far surface. It is painted as if it lay on the cut, so the part looks solid.
  float crossing = clippingPlanes[0].w / dot(vClipPosition, clippingPlanes[0].xyz);
  filled = uFill && !gl_FrontFacing && crossing > 0.0 && crossing < 1.0;
  #ifdef HOLLOW
    filled = false;
  #endif
  gl_FragDepth = gl_FragCoord.z;
  if (filled) {
    grainPlace = mix(cameraPosition, vPlace, crossing);
    #ifndef BEAT // the beating heart keeps its real depth, or the far wall of a chamber would close it
      float z = -vClipPosition.z * mix(crossing, 1.0, ${CAP_DEPTH}); // a trace of the real depth keeps nested parts in order
      gl_FragDepth = 0.5 - 0.5 * (vDepth.x + vDepth.y / z);
    #endif
  }
#endif
float height = grain(grainPlace, pixel);
diffuseColor.rgb = mix(diffuseColor.rgb, uPale, tendon) * (1.0 + (height - 0.5) * 2.0 * uGrain.y * (1.0 - 0.6 * tendon));
`;
const RELIEF = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 a = cross(dy, normal), b = cross(normal, dx);
  float area = dot(dx, a) * faceDirection;
  float lift = uGrain.z * (1.0 - 0.7 * tendon);
  normal = normalize(abs(area) * normal - sign(area) * lift * (dFdx(height) * a + dFdy(height) * b) + 1e-12 * normal);
  #if NUM_CLIPPING_PLANES > 0
    if (filled) normal = -clippingPlanes[0].xyz;
  #endif
}
`;

/** Rays cross more tissue where a surface is seen from the side. */
const XRAY = /* glsl */ `
#include <opaque_fragment>
if (uXray > 0.0) gl_FragColor = vec4(diffuse + totalEmissiveRadiance, diffuseColor.a * mix(0.12, 1.0, pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.0)));
`;

/** A material that draws the grain of its tissue, along the fibres when the mesh knows them. `userData` holds the colour of its tendons, and where a movement takes a bone. */
export function tissueMaterial(tissue: Tissue, geometry: BufferGeometry) {
  const [size, contrast, relief, roughness] = GRAIN[tissue];
  const material = new MeshStandardMaterial({ roughness, metalness: 0 });
  const pale = (material.userData.pale = new Color()), uTurn = (material.userData.turn = { value: new Quaternion() }), uShift = (material.userData.shift = { value: new Vector3() });
  const fibres = geometry.hasAttribute("_fibre");
  if (fibres) material.defines = { ...material.defines, FIBRES: "" };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uGrain: { value: new Vector3(size, contrast, relief) }, uPale: { value: pale }, uFill: cutFill, uXray: xray, uBetween: between, uBeating: beating, uValves: valves, uTurn, uShift });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlace;\nvarying vec2 vDepth;\n${fibres ? "attribute vec4 _fibre;\nvarying vec4 vFibre;" : ""}\n${MOVE}`)
      .replace("#include <project_vertex>", PROJECT)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;\nvDepth = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);\n${fibres ? "vFibre = _fibre;" : ""}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}`)
      .replace("#include <color_fragment>", COLOUR)
      .replace("#include <normal_fragment_maps>", RELIEF)
      .replace("#include <opaque_fragment>", XRAY);
  };
  material.customProgramCacheKey = () => `tissue-${fibres}`;
  return material;
}
