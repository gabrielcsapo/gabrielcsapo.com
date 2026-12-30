import React, { useMemo } from "react";
import rough from "roughjs";

// Excalifont (SIL Open Font License 1.1) — Excalidraw's hand-drawn typeface.
const excalifontUrl = new URL("./Excalifont-Regular.woff2", import.meta.url).href;

const SKETCH_STYLES = `
@font-face {
  font-family: "Excalifont";
  src: url("${excalifontUrl}") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
.excalidraw-sketch {
  --ex-ink: var(--ink);
  --ex-muted: var(--muted);
  --ex-green: #b2f2bb;
  --ex-pink: #ffc9c9;
  margin: 30px 0 34px;
}
:root.dark .excalidraw-sketch {
  --ex-green: #2c5e3e;
  --ex-pink: #743a41;
}
.excalidraw-sketch svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.excalidraw-sketch text {
  font-family: "Excalifont", cursive, sans-serif;
  font-weight: 400;
  fill: var(--ex-ink);
  user-select: none;
}
`;

const gen = rough.generator({ options: { fixedDecimalPlaceDigits: 1 } });

function roundedRectPath(x: number, y: number, w: number, h: number, r: number) {
  const cr = Math.min(r, w / 2, h / 2);
  return [
    `M ${x + cr} ${y}`,
    `L ${x + w - cr} ${y}`,
    `Q ${x + w} ${y}, ${x + w} ${y + cr}`,
    `L ${x + w} ${y + h - cr}`,
    `Q ${x + w} ${y + h}, ${x + w - cr} ${y + h}`,
    `L ${x + cr} ${y + h}`,
    `Q ${x} ${y + h}, ${x} ${y + h - cr}`,
    `L ${x} ${y + cr}`,
    `Q ${x} ${y}, ${x + cr} ${y}`,
    "Z",
  ].join(" ");
}

type Swatch = "none" | "green" | "pink";

const SWATCH_FILL: Record<Swatch, string | undefined> = {
  none: undefined,
  green: "var(--ex-green)",
  pink: "var(--ex-pink)",
};

function ExBox({
  x,
  y,
  w,
  h,
  seed,
  fill = "none",
  r,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
  fill?: Swatch;
  r?: number;
}) {
  const paths = useMemo(() => {
    const minSide = Math.min(w, h);
    const radius = r ?? (minSide <= 60 ? minSide * 0.24 : 16);
    const drawable = gen.path(roundedRectPath(x, y, w, h, radius), {
      seed,
      roughness: 0.65,
      bowing: 0.85,
      stroke: "var(--ex-ink)",
      strokeWidth: 1.25,
      fill: SWATCH_FILL[fill],
      fillStyle: "solid",
      preserveVertices: true,
    });
    return gen.toPaths(drawable);
  }, [x, y, w, h, seed, fill, r]);

  return (
    <g>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={p.fill ?? "none"}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

function ExCircle({
  cx,
  cy,
  d,
  seed,
  fill = "none",
}: {
  cx: number;
  cy: number;
  d: number;
  seed: number;
  fill?: Swatch;
}) {
  const paths = useMemo(() => {
    const drawable = gen.ellipse(cx, cy, d, d * 0.92, {
      seed,
      roughness: 0.55,
      bowing: 0.85,
      stroke: "var(--ex-ink)",
      strokeWidth: 1.2,
      fill: SWATCH_FILL[fill],
      fillStyle: "solid",
    });
    return gen.toPaths(drawable);
  }, [cx, cy, d, seed, fill]);

  return (
    <g>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={p.fill ?? "none"}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

function ExLine({
  x1,
  y1,
  x2,
  y2,
  seed,
  dashed = false,
  muted = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  seed: number;
  dashed?: boolean;
  muted?: boolean;
}) {
  const paths = useMemo(() => {
    const drawable = gen.line(x1, y1, x2, y2, {
      seed,
      roughness: dashed ? 0.45 : 0.6,
      bowing: 0.8,
      stroke: muted ? "var(--ex-muted)" : "var(--ex-ink)",
      strokeWidth: 1.2,
      disableMultiStroke: dashed,
    });
    return gen.toPaths(drawable);
  }, [x1, y1, x2, y2, seed, dashed, muted]);

  return (
    <g>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill="none"
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={dashed ? "6 6" : undefined}
        />
      ))}
    </g>
  );
}

function ExArrow({
  x1,
  y1,
  x2,
  y2,
  seed,
  dotted = false,
  bend = 0,
  wingLen,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  seed: number;
  dotted?: boolean;
  bend?: number;
  wingLen?: number;
}) {
  const { shaft, head } = useMemo(() => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const mx = (x1 + x2) / 2 + nx * bend;
    const my = y1 + dy * 0.5 + ny * bend;

    const shaftDrawable =
      bend === 0
        ? gen.line(x1, y1, x2, y2, {
            seed,
            roughness: dotted ? 0.35 : 0.65,
            bowing: 0.8,
            stroke: "var(--ex-ink)",
            strokeWidth: dotted ? 1.55 : 1.65,
            disableMultiStroke: dotted,
          })
        : gen.curve(
            [
              [x1, y1],
              [mx, my],
              [x2, y2],
            ],
            {
              seed,
              roughness: dotted ? 0.35 : 0.65,
              bowing: 0.8,
              stroke: "var(--ex-ink)",
              strokeWidth: dotted ? 1.55 : 1.65,
              disableMultiStroke: dotted,
            },
          );

    const tx = bend === 0 ? dx : x2 - mx;
    const ty = bend === 0 ? dy : y2 - my;
    const angle = Math.atan2(ty, tx);
    const wl = wingLen ?? (dotted ? 9 : 10);
    const spread = 0.46;

    const w1x = x2 - wl * Math.cos(angle - spread);
    const w1y = y2 - wl * Math.sin(angle - spread);
    const w2x = x2 - wl * Math.cos(angle + spread);
    const w2y = y2 - wl * Math.sin(angle + spread);

    const w1 = gen.line(w1x, w1y, x2, y2, {
      seed: seed + 13,
      roughness: 0.4,
      stroke: "var(--ex-ink)",
      strokeWidth: 1.55,
      disableMultiStroke: true,
    });
    const w2 = gen.line(w2x, w2y, x2, y2, {
      seed: seed + 29,
      roughness: 0.4,
      stroke: "var(--ex-ink)",
      strokeWidth: 1.55,
      disableMultiStroke: true,
    });

    return {
      shaft: gen.toPaths(shaftDrawable),
      head: [...gen.toPaths(w1), ...gen.toPaths(w2)],
    };
  }, [x1, y1, x2, y2, seed, dotted, bend, wingLen]);

  return (
    <g>
      {shaft.map((p, i) => (
        <path
          key={`s-${i}`}
          d={p.d}
          fill="none"
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={dotted ? "2.2 5.6" : undefined}
        />
      ))}
      {head.map((p, i) => (
        <path
          key={`h-${i}`}
          d={p.d}
          fill="none"
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

// Small 3-node directed import cycle (a -> b -> c -> a) for the import-x/no-cycle sketch.
function MiniImportGraph({
  x,
  y,
  seed,
  fill = "none",
}: {
  x: number;
  y: number;
  seed: number;
  fill?: Swatch;
}) {
  const ax = x;
  const ay = y;
  const bx = x + 68;
  const by = y - 4;
  const cx = x + 136;
  const cy = y + 2;

  return (
    <g>
      <ExCircle cx={ax} cy={ay} d={27} seed={seed + 1} fill={fill} />
      <text x={ax} y={ay + 5} textAnchor="middle" fontSize={14.5}>
        a
      </text>

      <ExCircle cx={bx} cy={by} d={27} seed={seed + 7} fill={fill} />
      <text x={bx} y={by + 5} textAnchor="middle" fontSize={14.5}>
        b
      </text>

      <ExCircle cx={cx} cy={cy} d={27} seed={seed + 13} fill={fill} />
      <text x={cx} y={cy + 5} textAnchor="middle" fontSize={14.5}>
        c
      </text>

      <ExArrow x1={ax + 16} y1={ay - 1} x2={bx - 16} y2={by} seed={seed + 19} wingLen={7} />
      <ExArrow x1={bx + 16} y1={by + 1} x2={cx - 16} y2={cy - 1} seed={seed + 23} wingLen={7} />
      <ExArrow
        x1={cx - 8}
        y1={cy + 15}
        x2={ax + 8}
        y2={ay + 15}
        seed={seed + 31}
        bend={18}
        wingLen={7}
      />
    </g>
  );
}

function SketchCanvas({
  ariaLabel,
  viewBox,
  maxWidth = 680,
  children,
}: {
  ariaLabel: string;
  viewBox: string;
  maxWidth?: number;
  children: React.ReactNode;
}) {
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="excalidraw-sketch"
      style={{ maxWidth, marginInline: "auto" }}
    >
      <style>{SKETCH_STYLES}</style>
      <svg viewBox={viewBox}>{children}</svg>
    </div>
  );
}

export function SeamDiagram() {
  return (
    <SketchCanvas
      ariaLabel="eslint.config.mjs and create(context) stay above the parserServices seam; below it sit tsc in V8 under ESLint, an empty object under oxlint 1.96, or oxc and tsrs under lintrs"
      viewBox="0 0 660 242"
    >
      {/* Top: what stays */}
      <ExBox x={118} y={14} w={172} h={45} seed={101} />
      <text x={204} y={42} textAnchor="middle" fontSize={18.5}>
        eslint.config.mjs
      </text>

      <ExArrow x1={296} y1={37} x2={346} y2={37} seed={107} />

      <ExBox x={352} y={13} w={168} h={46} seed={113} />
      <text x={436} y={42} textAnchor="middle" fontSize={18.5}>
        create(context)
      </text>

      {/* Dashed parserServices seam */}
      <ExLine x1={28} y1={106} x2={632} y2={107} seed={127} dashed muted />
      <text x={36} y={96} fontSize={16} style={{ fill: "var(--ex-muted)" }}>
        parserServices
      </text>

      {/* Three floors beneath parserServices */}
      <ExArrow x1={382} y1={63} x2={132} y2={146} seed={131} dotted bend={10} />
      <ExArrow x1={426} y1={63} x2={322} y2={146} seed={137} dotted />
      <ExArrow x1={468} y1={63} x2={516} y2={146} seed={139} bend={-8} />

      {/* ESLint floor */}
      <ExBox x={46} y={152} w={164} h={46} seed={149} />
      <text x={128} y={181} textAnchor="middle" fontSize={18}>
        espree + tsc
      </text>
      <text x={128} y={220} textAnchor="middle" fontSize={15.5} style={{ fill: "var(--ex-muted)" }}>
        eslint (in V8)
      </text>

      {/* oxlint JS plugin floor */}
      <ExBox x={290} y={153} w={62} h={44} seed={157} fill="pink" />
      <text x={321} y={181} textAnchor="middle" fontSize={19}>
        {"{}"}
      </text>
      <text x={321} y={220} textAnchor="middle" fontSize={15.5} style={{ fill: "var(--ex-muted)" }}>
        oxlint 1.96
      </text>

      {/* lintrs floor */}
      <ExBox x={438} y={151} w={156} h={48} seed={163} fill="green" />
      <text x={516} y={181} textAnchor="middle" fontSize={18.5}>
        oxc + tsrs
      </text>
      <text x={516} y={220} textAnchor="middle" fontSize={15.5} style={{ fill: "var(--ex-muted)" }}>
        lintrs (Rust)
      </text>
    </SketchCanvas>
  );
}

export function WorkerBoundaryDiagram() {
  return (
    <SketchCanvas
      ariaLabel="Inside one lintrs worker: oxc parses file n+1 into a 2-slot shared AST ring buffer while JS rules visit file n, and tsrs answers repeat type queries as { id } into V8's Map"
      viewBox="0 0 680 258"
    >
      <text x={32} y={22} fontSize={16} style={{ fill: "var(--ex-muted)" }}>
        V8
      </text>
      <text x={486} y={22} fontSize={16} style={{ fill: "var(--ex-muted)" }}>
        Rust
      </text>

      {/* Top row: oxc (file n+1) -> [ slot 0 | slot 1 ] -> JS rules (file n) */}
      <ExBox x={28} y={40} w={178} h={46} seed={211} />
      <text x={117} y={69} textAnchor="middle" fontSize={18}>
        JS rules (file n)
      </text>

      <text x={344} y={34} textAnchor="middle" fontSize={15} style={{ fill: "var(--ex-muted)" }}>
        raw AST ring
      </text>
      <ExBox x={278} y={42} w={132} h={42} seed={223} r={8} />
      <ExLine x1={344} y1={43} x2={344} y2={83} seed={227} />
      <text x={311} y={68} textAnchor="middle" fontSize={15}>
        slot 0
      </text>
      <text x={377} y={68} textAnchor="middle" fontSize={15}>
        slot 1
      </text>

      <ExBox x={478} y={39} w={168} h={46} seed={229} />
      <text x={562} y={68} textAnchor="middle" fontSize={18}>
        oxc (file n+1)
      </text>

      <ExArrow x1={472} y1={63} x2={415} y2={63} seed={233} />
      <ExArrow x1={273} y1={63} x2={212} y2={63} seed={239} />

      {/* JS rules -> Map<id, Type> */}
      <ExArrow x1={116} y1={91} x2={117} y2={136} seed={241} />
      <text x={128} y={118} fontSize={15} style={{ fill: "var(--ex-muted)" }}>
        getTypeAtLocation
      </text>

      {/* Bottom row: V8 type registry <-> tsrs checker */}
      <ExBox x={30} y={142} w={174} h={86} seed={251} />
      <text x={117} y={191} textAnchor="middle" fontSize={18}>
        {"Map<id, Type>"}
      </text>

      <ExBox x={476} y={140} w={170} h={88} seed={257} fill="green" />
      <text x={561} y={189} textAnchor="middle" fontSize={18.5}>
        tsrs checker
      </text>

      {/* Query across N-API */}
      <ExArrow x1={210} y1={154} x2={470} y2={154} seed={263} />
      <text x={340} y={144} textAnchor="middle" fontSize={15} style={{ fill: "var(--ex-muted)" }}>
        node offset
      </text>

      {/* Repeat hit: just { id } */}
      <ExArrow x1={470} y1={188} x2={210} y2={188} seed={269} />
      <text x={340} y={178} textAnchor="middle" fontSize={16.5}>
        {"{ id }"}
      </text>

      {/* First miss: full serialized Type */}
      <ExArrow x1={470} y1={218} x2={210} y2={218} seed={271} dotted />
      <text x={340} y={239} textAnchor="middle" fontSize={15} style={{ fill: "var(--ex-muted)" }}>
        full Type (first miss)
      </text>
    </SketchCanvas>
  );
}

export function ModuleGraphDiagram() {
  return (
    <SketchCanvas
      ariaLabel="With all rules in JS, import-x/no-cycle builds a second module graph in V8 beside tsrs's module graph in Rust; moving no-cycle to a Rust plugin walks tsrs's graph directly"
      viewBox="0 0 680 278"
    >
      <text x={22} y={22} fontSize={16} style={{ fill: "var(--ex-muted)" }}>
        all rules in js
      </text>

      {/* Left top: duplicate import graph inside V8 */}
      <ExBox x={18} y={36} w={278} h={104} seed={307} />
      <text x={34} y={61} fontSize={17}>
        import-x/no-cycle (V8)
      </text>
      <MiniImportGraph x={86} y={96} seed={311} fill="pink" />

      {/* Left bottom: tsrs already built the same import graph */}
      <ExBox x={20} y={156} w={276} h={104} seed={331} />
      <text x={36} y={181} fontSize={17.5}>
        tsrs (Rust)
      </text>
      <MiniImportGraph x={86} y={216} seed={337} />

      {/* Transition arrow */}
      <ExArrow x1={312} y1={148} x2={368} y2={148} seed={347} />

      <text x={388} y={22} fontSize={16} style={{ fill: "var(--ex-muted)" }}>
        no-cycle in rust
      </text>

      {/* Right top-left: remaining JS rules hold no module graph */}
      <ExBox x={386} y={44} w={148} h={48} seed={353} />
      <text x={460} y={74} textAnchor="middle" fontSize={17.5}>
        JS rules (V8)
      </text>
      <ExArrow x1={460} y1={96} x2={461} y2={150} seed={359} dotted />

      {/* Right top-right: native no-cycle plugin walks tsrs directly */}
      <ExBox x={552} y={78} w={114} h={46} seed={367} fill="green" />
      <text x={609} y={107} textAnchor="middle" fontSize={17.5}>
        no-cycle.rs
      </text>
      <ExArrow x1={609} y1={128} x2={607} y2={150} seed={373} />

      {/* Right bottom: single shared import graph in tsrs */}
      <ExBox x={388} y={156} w={278} h={104} seed={379} />
      <text x={404} y={181} fontSize={17.5}>
        tsrs (Rust)
      </text>
      <MiniImportGraph x={456} y={216} seed={383} />
    </SketchCanvas>
  );
}
