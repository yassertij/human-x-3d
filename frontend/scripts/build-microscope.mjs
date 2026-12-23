/**
 * Prepares the microscope drawings of the organs (HuBMAP 2D FTU illustrations, CC BY 4.0).
 *
 *   node scripts/build-microscope.mjs <folder with the .svg files and ftu.json> [drawing …]
 *
 * For each drawing it writes, in public/micro, a picture without the English labels (.webp) and the outline of
 * its cells, one path for each cell type (.json). Names and texts live in src/data/microscope.ts.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import sharp from "sharp";

const [source, ...only] = process.argv.slice(2);
const OUT = join(import.meta.dirname, "../public/micro");
/**
 * The drawings to prepare. `scale` was read on the drawing: micrometres, then the length of the scale bar.
 * `blackIsLabel`: its labels have no layer of their own, but nothing else is black. `drop`: ids of other labels.
 * `crop`: x, y, width, height, when the space around the cells holds something else.
 */
const DRAWINGS = JSON.parse(await readFile(join(import.meta.dirname, "microscope-drawings.json"), "utf8"));
const LONG_SIDE = 1500;

const NUMBER = /-?(\d+\.?\d*|\.\d+)(e-?\d+)?/gi;
const numbers = (text) => (text.match(NUMBER) ?? []).map(Number);
/** One decimal is enough. Arcs are left alone: their flags may be stuck to the next number. */
const round = (path) => (/a/i.test(path) ? path : path.replace(/[\s,]+/g, " ").replace(NUMBER, (x) => ` ${+(+x).toFixed(1)}`).replace(/ +/g, " ").replace(/ -/g, "-").replace(/([a-z]) /gi, "$1").trim());
/** The outline of a shape as a path, and its corners when it only has straight sides. */
function outline(el) {
  const get = (name) => +(el.getAttribute(name) ?? 0);
  switch (el.localName) {
    case "path": return round(el.getAttribute("d"));
    case "polygon": case "polyline": return `M${round(el.getAttribute("points"))}Z`;
    case "rect": return `M${get("x")} ${get("y")}h${get("width")}v${get("height")}h${-get("width")}Z`;
    case "circle": case "ellipse": {
      const rx = get("r") || get("rx"), ry = get("r") || get("ry");
      return `M${get("cx") - rx} ${get("cy")}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
    }
    default: return "";
  }
}

/** Reads a property of a shape, given by the shape itself, by its class or by a group around it. */
function styles(doc) {
  const byClass = new Map();
  for (const [, names, body] of [...doc.querySelectorAll("style")].map((s) => s.textContent).join("\n").matchAll(/([^{}]+)\{([^}]*)\}/g))
    for (const name of names.split(",").map((n) => n.trim().slice(1)))
      byClass.set(name, { ...byClass.get(name), ...Object.fromEntries(body.split(";").map((line) => line.split(":").map((x) => x.trim())).filter((x) => x[1])) });
  const read = (el, property) => {
    if (!el?.getAttribute) return undefined;
    const own = (el.getAttribute("class") ?? "").split(/\s+/).map((c) => byClass.get(c)?.[property]).find(Boolean);
    return own ?? el.getAttribute(property) ?? read(el.parentNode, property);
  };
  return read;
}
const isGrey = (color) => !color || /^#(?:([0-9a-f])\1\1|([0-9a-f]{2})\2\2)$|^(black|white|gr[ae]y)$/i.test(color);
/** Label lines are straight, long, and white, grey or black. Some are drawn as thin shapes with four corners. */
function isLabelLine(el, read, size) {
  const p = el.localName === "line" ? ["x1", "y1", "x2", "y2"].map((n) => +(el.getAttribute(n) ?? 0)) : numbers(el.getAttribute("points") ?? "");
  if (p.length === 4) return isGrey(read(el, "stroke")) && Math.hypot(p[2] - p[0], p[3] - p[1]) > size * 0.02;
  if (p.length !== 8 && p.length !== 10) return false;
  const at = (i) => [p[(2 * i) % 8], p[(2 * i + 1) % 8]], sides = [0, 1, 2, 3].map((i) => Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]));
  const area = Math.abs([0, 1, 2, 3].reduce((sum, i) => sum + at(i)[0] * at(i + 1)[1] - at(i + 1)[0] * at(i)[1], 0)) / 2, length = Math.max(...sides);
  return isGrey(read(el, "fill")) && length > size * 0.02 && area / length < 2.6;
}

const { "@graph": drawings } = JSON.parse(await readFile(join(source, "ftu.json"), "utf8"));
await mkdir(OUT, { recursive: true });
for (const drawing of drawings) {
  const id = drawing["@id"].split("/").pop();
  if (!DRAWINGS[id] || (only.length && !only.includes(id))) continue;
  const doc = new JSDOM(await readFile(join(source, "svg", `2d-ftu-${id}.svg`), "utf8"), { contentType: "image/svg+xml" }).window.document;
  const root = doc.documentElement, read = styles(doc), { crop, scale, blackIsLabel, drop: labels = [] } = DRAWINGS[id];
  const crosswalk = [...doc.querySelectorAll("g")].find((g) => /^crosswalk$/i.test(g.id));

  // One path for each cell type. Ids are written in several ways in the drawings: compare their letters and digits only.
  const plain = (text) => text.replace(/_x([0-9A-F]{2})_/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/[^a-z0-9]/gi, "").toLowerCase();
  const shapes = new Map();
  for (const el of crosswalk.querySelectorAll("[id]")) shapes.set(plain(el.id), [...(shapes.get(plain(el.id)) ?? []), el]);
  const cells = new Map();
  let missing = 0;
  for (const { svg_id, label } of drawing.mapping) {
    const found = (shapes.get(plain(svg_id)) ?? []).flatMap((el) => (el.localName === "g" ? [...el.querySelectorAll("path,polygon,polyline,rect,circle,ellipse")] : [el]));
    if (!found.length) missing++;
    for (const el of found) cells.set(label, `${cells.get(label) ?? ""}${outline(el)}`);
  }

  const [, , width, height] = numbers(root.getAttribute("viewBox")), size = Math.max(width, height);
  const drop = new Set([...doc.querySelectorAll("g")].filter((g) => labels.includes(g.id) || (/^labels?$/i.test(g.id) && g.querySelectorAll("*").length < 1000)));
  for (const el of doc.querySelectorAll("line,polyline,polygon,path,rect,image")) {
    if (crosswalk.contains(el) || el.closest("defs,clipPath")) continue;
    const fill = read(el, "fill");
    // The red disk is the logo of the scale bar.
    if (el.localName === "image" || fill === "#ff0043") drop.add(fill === "#ff0043" && el.parentNode.children.length < 60 ? el.parentNode : el);
    else if (isLabelLine(el, read, size) || (blackIsLabel && !read(el, "stroke") && (!fill || /^(#000(000)?|black)$/i.test(fill)))) drop.add(el);
  }
  for (const el of drop) el.remove();
  // The space taken by the cells: draw them alone, then trim the white around them.
  const alone = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(width)}" height="${Math.ceil(height)}"><path d="${[...cells.values()].join("")}"/></svg>`;
  const { trimOffsetLeft: left, trimOffsetTop: top, width: w, height: h } = (await sharp(Buffer.from(alone), { unlimited: true }).flatten({ background: "#fff" }).trim().toBuffer({ resolveWithObject: true })).info;
  const pad = 0.03 * Math.max(w, h), x = Math.max(0, -left - pad), y = Math.max(0, -top - pad);
  const view = crop ?? [x, y, Math.min(width, w - left + pad) - x, Math.min(height, h - top + pad) - y];
  root.setAttribute("viewBox", view.join(" "));
  const zoom = LONG_SIDE / Math.max(view[2], view[3]);
  root.setAttribute("width", String(Math.round(view[2] * zoom)));
  root.setAttribute("height", String(Math.round(view[3] * zoom)));
  const picture = await sharp(Buffer.from(root.outerHTML), { unlimited: true }).flatten({ background: "#ffffff" }).webp({ quality: 82 }).toFile(join(OUT, `${id}.webp`));
  const json = JSON.stringify({ view: view.map((x) => +x.toFixed(1)), scale, cells: Object.fromEntries(cells) });
  await writeFile(join(OUT, `${id}.json`), json);
  console.log(id, `${cells.size} cell types, ${missing} shapes not found, ${drop.size} labels removed, picture ${Math.round(picture.size / 1024)} KB, outlines ${Math.round(json.length / 1024)} KB`);
}
