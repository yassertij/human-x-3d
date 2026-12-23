import { CylinderGeometry } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { expect, test } from "vitest";
import { FIBRE_BOX, fibres } from "./fibres.mjs";

/** A muscle 20 cm long whose lower third is a thin tendon. */
function spindle() {
  const g = new CylinderGeometry(0.02, 0.02, 0.2, 24, 40);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.03) { p.setX(i, p.getX(i) * 0.15); p.setZ(i, p.getZ(i) * 0.15); }
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return { positions: m.attributes.position.array, normals: m.attributes.normal.array, indices: Uint32Array.from(m.index.array) };
}

test("a fibre keeps one crossing point from end to end, and the thin part is tendon", () => {
  const mesh = spindle(), out = fibres("test muscle", mesh, [[], []]);
  const flesh = [], tendon = [];
  for (let v = 0; v < mesh.positions.length / 3; v++) {
    const [x, y, z] = mesh.positions.subarray(v * 3, v * 3 + 3), radius = Math.hypot(x, z);
    if (y > -0.02 && y < 0.07) {
      flesh.push(out[v * 4 + 3]);
      // On a straight muscle a fibre crosses the middle above or below its point; the far side is 40 mm away.
      expect(Math.hypot(out[v * 4] * FIBRE_BOX - x, out[v * 4 + 2] * FIBRE_BOX - z)).toBeLessThan(0.008);
    } else if (y < -0.05 && radius > 0.001) tendon.push(out[v * 4 + 3]);
  }
  expect(Math.max(...flesh)).toBeLessThan(0.2);
  expect(Math.min(...tendon)).toBeGreaterThan(0.8);
});

test("the external and internal obliques cross, whatever the side", () => {
  const mesh = { positions: new Float32Array([0.13, 1, 0.1, 0.08, 1, 0.19]), normals: new Float32Array(6), indices: new Uint32Array() };
  const forwards = (name) => { const out = fibres(name, mesh, [[], []]); return out[4] - out[0]; };
  expect(forwards("left external oblique")).toBeGreaterThan(0);
  expect(forwards("left internal oblique")).toBeLessThan(0);
});
