import fs from "node:fs/promises";
import rough from "roughjs";

const FILL_MAP = new Map([
  ["#ffffff", "var(--ex-surface)"],
  ["#fff", "var(--ex-surface)"],
  ["#f8f9fa", "color-mix(in srgb, var(--ex-rule) 22%, var(--ex-surface))"],
  ["#f1f3f5", "color-mix(in srgb, var(--ex-rule) 30%, var(--ex-surface))"],
  ["#e9ecef", "color-mix(in srgb, var(--ex-rule) 36%, var(--ex-surface))"],
  ["#dee2e6", "color-mix(in srgb, var(--ex-rule) 44%, var(--ex-surface))"],
  ["#ffc9c9", "var(--ex-pink-fill)"],
  ["#ffa8a8", "var(--ex-pink-fill)"],
  ["#ffe3e3", "var(--ex-pink-fill)"],
  ["#b2f2bb", "var(--ex-green-fill)"],
  ["#8ce99a", "var(--ex-green-fill)"],
  ["#d3f9d8", "var(--ex-green-fill)"],
  ["#a5d8ff", "var(--ex-blue-fill)"],
  ["#d0ebff", "var(--ex-blue-fill)"],
  ["#ffec99", "var(--ex-yellow-fill)"],
  ["#fff3bf", "var(--ex-yellow-fill)"],
  ["#d0bfff", "var(--ex-purple-fill)"],
  ["#e5dbff", "var(--ex-purple-fill)"],
]);

const STROKE_MAP = new Map([
  ["#1e1e1e", "var(--ex-ink)"],
  ["#000000", "var(--ex-ink)"],
  ["#000", "var(--ex-ink)"],
  ["#343a40", "var(--ex-ink)"],
  ["#495057", "var(--ex-muted)"],
  ["#868e96", "var(--ex-muted)"],
  ["#adb5bd", "var(--ex-rule)"],
  ["#ced4da", "var(--ex-rule)"],
  ["#e03131", "var(--ex-pink-stroke)"],
  ["#c92a2a", "var(--ex-pink-stroke)"],
  ["#fa5252", "var(--ex-pink-stroke)"],
  ["#2f9e44", "var(--ex-green-stroke)"],
  ["#2b8a3e", "var(--ex-green-stroke)"],
  ["#40c057", "var(--ex-green-stroke)"],
  ["#1971c2", "var(--ex-blue-stroke)"],
  ["#1864ab", "var(--ex-blue-stroke)"],
  ["#e67700", "var(--ex-yellow-stroke)"],
  ["#f08c00", "var(--ex-yellow-stroke)"],
  ["#6741d9", "var(--ex-purple-stroke)"],
  ["#7048e8", "var(--ex-purple-stroke)"],
]);

function mapFill(color) {
  if (!color || color === "transparent" || color === "none") return "none";
  const key = String(color).trim().toLowerCase();
  return FILL_MAP.get(key) ?? STROKE_MAP.get(key) ?? color;
}

function mapStroke(color) {
  if (!color || color === "transparent" || color === "none") return "none";
  const key = String(color).trim().toLowerCase();
  return STROKE_MAP.get(key) ?? FILL_MAP.get(key) ?? color;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function trimPathPrecision(d) {
  return d.replace(/-?\d+\.\d{3,}/g, (num) => String(Number(Number(num).toFixed(2))));
}

function adjustRoughness(el) {
  const base = el.roughness ?? 1;
  if (base === 0) return 0;
  if (el.type === "rectangle" || el.type === "diamond" || el.type === "ellipse") {
    const minSide = Math.min(Math.abs(el.width || 0), Math.abs(el.height || 0));
    if (minSide < 22) return base * 0.28;
    if (minSide < 36) return base * 0.5;
  }
  return base * 0.85;
}

function cornerRadius(w, h, roundness) {
  if (!roundness) return 0;
  const minSide = Math.min(w, h);
  if (typeof roundness.value === "number") {
    return Math.min(roundness.value, minSide / 2);
  }
  if (minSide <= 28) return Math.min(4.5, minSide * 0.24);
  return Math.min(12, minSide * 0.2);
}

function roundedRectSvgPath(x, y, w, h, r) {
  if (r <= 0.5) {
    return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
  }
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h - r}`,
    `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
    `L ${x + r} ${y + h}`,
    `Q ${x} ${y + h} ${x} ${y + h - r}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

function dashFor(strokeStyle, strokeWidth) {
  if (strokeStyle === "dashed") return [8, 6];
  if (strokeStyle === "dotted")
    return [Math.max(1.6, strokeWidth * 1.3), Math.max(4, strokeWidth * 3.2)];
  return undefined;
}

function roughPathsToSvg(generator, drawable, strokeStyle) {
  const paths = generator.toPaths(drawable);
  return paths
    .map((p) => {
      const attrs = [`d="${trimPathPrecision(p.d)}"`];
      const fill = p.fill && p.fill !== "none" ? p.fill : "none";
      const stroke = p.stroke && p.stroke !== "none" ? p.stroke : "none";
      attrs.push(`fill="${fill}"`);
      attrs.push(`stroke="${stroke}"`);
      if (stroke !== "none") {
        attrs.push(`stroke-width="${Number((p.strokeWidth ?? 1).toFixed(2))}"`);
        attrs.push(`stroke-linecap="round"`);
        attrs.push(`stroke-linejoin="round"`);
        const dash =
          p.strokeLineDash ??
          (strokeStyle !== "solid" ? dashFor(strokeStyle, p.strokeWidth ?? 1) : undefined);
        if (dash && fill === "none") {
          attrs.push(`stroke-dasharray="${dash.join(" ")}"`);
        }
      }
      return `<path ${attrs.join(" ")} />`;
    })
    .join("");
}

function fontFamilyFor(code) {
  if (code === 3) return '"Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace';
  if (code === 2 || code === 4) return "var(--sans)";
  return "var(--excalifont)";
}

function wrapTransform(el, inner, cx, cy) {
  const parts = [];
  if (el.opacity !== undefined && el.opacity < 100) {
    parts.push(`opacity="${(el.opacity / 100).toFixed(2)}"`);
  }
  if (el.angle) {
    const deg = ((el.angle * 180) / Math.PI).toFixed(2);
    parts.push(`transform="rotate(${deg} ${cx.toFixed(2)} ${cy.toFixed(2)})"`);
  }
  return parts.length ? `<g ${parts.join(" ")}>${inner}</g>` : inner;
}

function renderArrowhead(generator, tipX, tipY, fromX, fromY, opts, wingSize) {
  const angle = Math.atan2(tipY - fromY, tipX - fromX);
  const spread = (25 * Math.PI) / 180;
  const x1 = tipX - Math.cos(angle - spread) * wingSize;
  const y1 = tipY - Math.sin(angle - spread) * wingSize;
  const x2 = tipX - Math.cos(angle + spread) * wingSize;
  const y2 = tipY - Math.sin(angle + spread) * wingSize;
  const headOpts = {
    ...opts,
    fill: undefined,
    strokeLineDash: undefined,
    roughness: Math.min(0.55, opts.roughness ?? 0.5),
  };
  const w1 = generator.line(x1, y1, tipX, tipY, headOpts);
  const w2 = generator.line(x2, y2, tipX, tipY, headOpts);
  return roughPathsToSvg(generator, w1, "solid") + roughPathsToSvg(generator, w2, "solid");
}

function renderSceneToSvg(scene) {
  const generator = rough.generator();
  const elements = (scene.elements ?? []).filter((el) => !el.isDeleted);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includePoint = (px, py) => {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  };

  for (const el of elements) {
    if (el.type === "arrow" || el.type === "line") {
      const pts = el.points?.length ? el.points : [[0, 0], [el.width || 0, el.height || 0]];
      for (const [dx, dy] of pts) {
        includePoint(el.x + dx, el.y + dy);
      }
      continue;
    }
    const w = el.width ?? 0;
    const h = el.height ?? 0;
    const cx = el.x + w / 2;
    const cy = el.y + h / 2;
    const corners = [
      [el.x, el.y],
      [el.x + w, el.y],
      [el.x + w, el.y + h],
      [el.x, el.y + h],
    ];
    for (const [px, py] of corners) {
      if (el.angle) {
        const cos = Math.cos(el.angle);
        const sin = Math.sin(el.angle);
        const rx = cx + (px - cx) * cos - (py - cy) * sin;
        const ry = cy + (px - cx) * sin + (py - cy) * cos;
        includePoint(rx, ry);
      } else {
        includePoint(px, py);
      }
    }
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 100;
    maxY = 60;
  }

  const pad = 14;
  const vx = Math.floor(minX - pad);
  const vy = Math.floor(minY - pad);
  const vw = Math.ceil(maxX - minX + pad * 2);
  const vh = Math.ceil(maxY - minY + pad * 2);

  const chunks = [];

  for (const el of elements) {
    const stroke = mapStroke(el.strokeColor || "#1e1e1e");
    const fill = mapFill(el.backgroundColor);
    const strokeStyle = el.strokeStyle || "solid";
    const strokeWidth = el.strokeWidth ?? 1.25;
    const roughness = adjustRoughness(el);
    const dash = dashFor(strokeStyle, strokeWidth);

    const opts = {
      seed: el.seed ?? 1,
      roughness,
      stroke: stroke === "none" ? "none" : stroke,
      strokeWidth,
      fill: fill !== "none" ? fill : undefined,
      fillStyle: el.fillStyle || "solid",
      fillWeight: Math.max(0.8, strokeWidth * 0.7),
      hachureGap: 6,
      preserveVertices: true,
      disableMultiStroke: strokeStyle !== "solid" || roughness < 0.35,
      strokeLineDash: dash,
    };

    if (el.type === "rectangle") {
      const w = el.width ?? 0;
      const h = el.height ?? 0;
      const r = cornerRadius(w, h, el.roundness);
      let inner = "";
      if (fill !== "none" && (el.fillStyle || "solid") === "solid") {
        inner += `<rect x="${el.x.toFixed(2)}" y="${el.y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${r.toFixed(2)}" ry="${r.toFixed(2)}" fill="${fill}" />`;
      }
      const d = roundedRectSvgPath(el.x, el.y, w, h, r);
      const strokeDrawable = generator.path(d, {
        ...opts,
        fill: (el.fillStyle || "solid") === "solid" ? undefined : opts.fill,
      });
      inner += roughPathsToSvg(generator, strokeDrawable, strokeStyle);
      chunks.push(wrapTransform(el, inner, el.x + w / 2, el.y + h / 2));
      continue;
    }

    if (el.type === "ellipse") {
      const w = el.width ?? 0;
      const h = el.height ?? 0;
      const cx = el.x + w / 2;
      const cy = el.y + h / 2;
      const drawable = generator.ellipse(cx, cy, w, h, opts);
      chunks.push(wrapTransform(el, roughPathsToSvg(generator, drawable, strokeStyle), cx, cy));
      continue;
    }

    if (el.type === "diamond") {
      const w = el.width ?? 0;
      const h = el.height ?? 0;
      const pts = [
        [el.x + w / 2, el.y],
        [el.x + w, el.y + h / 2],
        [el.x + w / 2, el.y + h],
        [el.x, el.y + h / 2],
      ];
      const drawable = generator.polygon(pts, opts);
      chunks.push(
        wrapTransform(
          el,
          roughPathsToSvg(generator, drawable, strokeStyle),
          el.x + w / 2,
          el.y + h / 2,
        ),
      );
      continue;
    }

    if (el.type === "line" || el.type === "arrow") {
      const rel = el.points?.length ? el.points : [[0, 0], [el.width || 0, el.height || 0]];
      const abs = rel.map(([dx, dy]) => [el.x + dx, el.y + dy]);
      const lineOpts = { ...opts, fill: undefined };
      let inner = "";
      if (abs.length === 2) {
        const d = generator.line(abs[0][0], abs[0][1], abs[1][0], abs[1][1], lineOpts);
        inner += roughPathsToSvg(generator, d, strokeStyle);
      } else if (el.roundness) {
        const d = generator.curve(abs, lineOpts);
        inner += roughPathsToSvg(generator, d, strokeStyle);
      } else {
        const d = generator.linearPath(abs, lineOpts);
        inner += roughPathsToSvg(generator, d, strokeStyle);
      }
      if (el.type === "arrow" && abs.length >= 2) {
        const wing = Math.max(7.5, strokeWidth * 5.6);
        if (el.endArrowhead !== null) {
          const last = abs[abs.length - 1];
          const prev = abs[abs.length - 2];
          inner += renderArrowhead(generator, last[0], last[1], prev[0], prev[1], lineOpts, wing);
        }
        if (el.startArrowhead === "arrow") {
          const first = abs[0];
          const second = abs[1];
          inner += renderArrowhead(
            generator,
            first[0],
            first[1],
            second[0],
            second[1],
            lineOpts,
            wing,
          );
        }
      }
      chunks.push(wrapTransform(el, inner, el.x, el.y));
      continue;
    }

    if (el.type === "text" && el.text) {
      const fontSize = el.fontSize ?? 18;
      const lineHeight = el.lineHeight ?? 1.25;
      const lh = fontSize * lineHeight;
      const lines = String(el.text).split("\n");
      const w = el.width ?? 0;
      const h = el.height ?? lines.length * lh;
      const align = el.textAlign || "left";
      const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
      const tx = align === "center" ? el.x + w / 2 : align === "right" ? el.x + w : el.x;
      const family = escapeXml(fontFamilyFor(el.fontFamily ?? 5));
      const textColor = stroke === "none" ? "var(--ex-ink)" : stroke;
      const tspans = lines
        .map((line, idx) => {
          const ty = el.y + idx * lh + fontSize * 0.84;
          return `<tspan x="${tx.toFixed(2)}" y="${ty.toFixed(2)}">${escapeXml(line)}</tspan>`;
        })
        .join("");
      const textSvg = `<text fill="${textColor}" font-family="${family}" font-size="${fontSize}" text-anchor="${anchor}" xml:space="preserve">${tspans}</text>`;
      chunks.push(wrapTransform(el, textSvg, el.x + w / 2, el.y + h / 2));
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}">${chunks.join("")}</svg>`;
}

export function excalidraw() {
  return {
    name: "vite-plugin-excalidraw",
    async load(id) {
      const cleanId = id.split("?")[0];
      if (
        !cleanId.endsWith(".excalidraw") &&
        !cleanId.endsWith(".excalidraw.json") &&
        !cleanId.endsWith(".excalidraw.svg")
      ) {
        return null;
      }
      this.addWatchFile(cleanId);
      const raw = await fs.readFile(cleanId, "utf8");
      if (cleanId.endsWith(".excalidraw.svg")) {
        return `export default { kind: "excalidraw", svg: ${JSON.stringify(raw)} };`;
      }
      const scene = JSON.parse(raw);
      const svg = renderSceneToSvg(scene);
      return `export default { kind: "excalidraw", svg: ${JSON.stringify(svg)} };`;
    },
  };
}
