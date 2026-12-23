import { expect, it } from "vitest";
import { placeLabels } from "./place-labels";

it("keeps labels apart, inside the view, and prefers large structures when there is no room", () => {
  const seen = new Map(Array.from({ length: 30 }, (_, i) => [`S${i}`, Array.from({ length: i + 1 }, () => ({ x: 10, y: 190 }))]));
  seen.set("RIGHT", [{ x: 90, y: 50 }]);
  const labels = placeLabels(seen, 100, 200);
  const left = labels.filter((l) => l.side === "left");
  expect(left.map((l) => l.id).sort()).toEqual(Array.from({ length: 10 }, (_, i) => `S${i + 20}`).sort());
  const ys = left.map((l) => l.labelY);
  expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
  expect(Math.max(...ys)).toBeLessThanOrEqual(190);
  ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(20));
  expect(labels.at(-1)).toMatchObject({ id: "RIGHT", side: "right", labelY: 50 });
});
