import React, { useState, type MouseEvent } from "react";
import benchData from "./benchData.json";

type Role = "baseline" | "oxlint" | "lintrs-js" | "lintrs-rust";
type MetricKey = "wallMs" | "peakMemoryMB";

interface RangeStat {
  median: number;
  min: number;
  max: number;
}

interface Scenario {
  id: string;
  name: string;
  role: Role;
  unsupported?: string;
  wallMs?: RangeStat;
  peakMemoryMB?: RangeStat;
  peakHeapMB?: number;
  memoryTimeline?: [number, number][];
}

interface Suite {
  id: string;
  title: string;
  subtitle: string;
  baseline: string;
  scenarios: Scenario[];
}

const PLOT_STYLES = `
.lintrs-plot {
  --plot-baseline: #868e96;
  --plot-oxlint: #b87352;
  --plot-js: #4f7397;
  --plot-rust: #2f855a;
  --plot-grid: color-mix(in srgb, var(--rule) 58%, transparent);
  --plot-track: color-mix(in srgb, var(--panel) 82%, var(--rule));
  margin: 34px 0 38px;
  padding: 20px 22px 18px;
  border: 1px solid var(--rule);
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel) 48%, var(--paper));
  font-family: var(--sans);
  font-variant-numeric: tabular-nums;
}
:root.dark .lintrs-plot {
  --plot-baseline: #8c95a2;
  --plot-oxlint: #d69a7c;
  --plot-js: #8fb1d3;
  --plot-rust: #69db7c;
}
.lintrs-plot-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 14px;
}
.lintrs-plot-heading {
  margin: 0;
  font-family: var(--serif);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--ink);
}
.lintrs-plot-sub {
  margin: 3px 0 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--muted);
}
.lintrs-plot-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin: 0 0 10px;
  padding: 0 !important;
  list-style: none !important;
  font-size: 13px;
  color: var(--ink);
}
.lintrs-plot-legend li {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 !important;
}
.lintrs-plot-swatch {
  display: inline-block;
  width: 14px;
  height: 3px;
  border-radius: 2px;
}
.lintrs-role-baseline {
  color: var(--plot-baseline);
}
.lintrs-role-oxlint {
  color: var(--plot-oxlint);
}
.lintrs-role-lintrs-js {
  color: var(--plot-js);
}
.lintrs-role-lintrs-rust {
  color: var(--plot-rust);
}
.lintrs-plot-stage {
  position: relative;
}
.lintrs-plot-stage svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.lintrs-plot-tooltip {
  position: absolute;
  top: 8px;
  z-index: 4;
  display: grid;
  gap: 4px;
  min-width: 214px;
  padding: 8px 11px;
  border: 1px solid var(--rule);
  border-radius: 6px;
  background: var(--paper);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
  font-size: 12.5px;
  line-height: 1.4;
  color: var(--ink);
  pointer-events: none;
}
.lintrs-plot-tooltip-time {
  font-weight: 700;
  color: var(--muted);
  margin-bottom: 1px;
}
.lintrs-plot-tooltip-row {
  display: flex;
  align-items: center;
  gap: 7px;
}
.lintrs-plot-tooltip-val {
  margin-left: auto;
  padding-left: 12px;
  font-weight: 600;
}
.lintrs-plot-toggle {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--rule);
  border-radius: 6px;
  background: var(--paper);
}
.lintrs-plot-toggle button {
  padding: 4px 11px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
}
.lintrs-plot-toggle button[aria-pressed="true"] {
  background: var(--ink);
  color: var(--paper);
}
.lintrs-suite + .lintrs-suite {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--plot-grid);
}
.lintrs-suite-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--ink);
}
.lintrs-suite-meta {
  margin: 1px 0 10px;
  font-size: 12.5px;
  color: var(--muted);
}
.lintrs-bars {
  margin: 0 !important;
  padding: 0 !important;
  list-style: none !important;
  display: grid;
  gap: 8px;
}
.lintrs-bar-row {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr) 128px;
  align-items: center;
  gap: 12px;
  margin: 0 !important;
}
.lintrs-bar-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lintrs-bar-row.is-baseline .lintrs-bar-label {
  color: var(--muted);
}
.lintrs-bar-lane {
  position: relative;
  height: 18px;
  display: flex;
  align-items: center;
}
.lintrs-bar-track {
  position: relative;
  width: 100%;
  height: 10px;
  border-radius: 3px;
  background: var(--plot-track);
}
.lintrs-bar-fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 3px;
  background: currentColor;
  transition: width 0.22s ease;
}
.lintrs-bar-whisker {
  position: absolute;
  top: 50%;
  height: 8px;
  transform: translateY(-50%);
  border-left: 1.5px solid var(--ink);
  border-right: 1.5px solid var(--ink);
  opacity: 0.55;
  transition: left 0.22s ease, width 0.22s ease;
}
.lintrs-bar-whisker::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1.5px;
  transform: translateY(-50%);
  background: var(--ink);
}
.lintrs-bar-readout {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 7px;
  font-size: 13px;
  white-space: nowrap;
}
.lintrs-bar-val {
  font-weight: 700;
  color: var(--ink);
}
.lintrs-bar-delta {
  font-size: 12px;
  font-weight: 600;
  color: var(--plot-rust);
}
.lintrs-bar-delta.is-neutral {
  color: var(--muted);
  font-weight: 500;
}
.lintrs-bar-delta.is-slower {
  color: var(--plot-oxlint);
}
.lintrs-bar-unsupported {
  grid-column: 2 / -1;
  font-size: 12.5px;
  font-style: italic;
  color: var(--muted);
}
.lintrs-plot-footnote {
  margin: 16px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--plot-grid);
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}
@media (max-width: 640px) {
  .lintrs-plot {
    padding: 16px 15px 14px;
  }
  .lintrs-bar-row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 3px 10px;
  }
  .lintrs-bar-label {
    grid-column: 1 / -1;
  }
  .lintrs-bar-unsupported {
    grid-column: 1 / -1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lintrs-bar-fill,
  .lintrs-bar-whisker {
    transition: none;
  }
}
`;

function formatSeconds(ms: number) {
  const sec = ms / 1000;
  return sec >= 20 ? `${sec.toFixed(1)} s` : `${sec.toFixed(2)} s`;
}

function formatMemory(mb: number) {
  if (mb >= 2000) return `${(mb / 1000).toFixed(1)} GB`;
  return `${Math.round(mb).toLocaleString("en-US")} MB`;
}

function formatGB(mb: number) {
  return `${(mb / 1000).toFixed(1)} GB`;
}

function sampleAt(timeline: [number, number][], seconds: number) {
  if (seconds > timeline[timeline.length - 1][0]) return undefined;
  let current = timeline[0];
  for (const point of timeline) {
    if (point[0] > seconds) break;
    current = point;
  }
  return current;
}

export function N8nMemoryPlot() {
  const [hoverSec, setHoverSec] = useState<number | undefined>();
  const suite = (benchData.suites as Suite[]).find((item) => item.id === "n8n-cli")!;
  const scenarios = suite.scenarios.filter((item) => item.memoryTimeline?.length);

  const width = 660;
  const height = 252;
  const margin = { top: 18, right: 16, bottom: 30, left: 46 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const xMax = 210;
  const yMaxGB = 16;
  const xTicks = [0, 50, 100, 150, 200];
  const yTicks = [0, 4, 8, 12, 16];

  const x = (sec: number) => margin.left + (sec / xMax) * plotWidth;
  const y = (mb: number) => margin.top + plotHeight - (mb / 1000 / yMaxGB) * plotHeight;

  const onMove = (event: MouseEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setHoverSec(Math.max(0, Math.min(1, ratio)) * xMax);
  };

  const hovered =
    hoverSec === undefined
      ? []
      : scenarios.map((scenario) => ({
          scenario,
          point: sampleAt(scenario.memoryTimeline!, hoverSec),
        }));

  return (
    <figure className="lintrs-plot">
      <style>{PLOT_STYLES}</style>
      <div className="lintrs-plot-header">
        <div>
          <p className="lintrs-plot-heading">Memory over the run · n8n packages/cli</p>
          <p className="lintrs-plot-sub">
            Total footprint sampled every 100 ms across 4,551 files (16 GB heap ceiling)
          </p>
        </div>
      </div>

      <ul className="lintrs-plot-legend">
        {scenarios.map((scenario) => (
          <li key={scenario.id}>
            <span
              className={`lintrs-plot-swatch lintrs-role-${scenario.role}`}
              style={{ background: "currentColor" }}
            />
            <span>{scenario.name}</span>
          </li>
        ))}
      </ul>

      <div className="lintrs-plot-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Process memory over time on n8n packages/cli: ESLint climbs to 14.9 GB over 204.7 seconds, lintrs with JS rules finishes in 60.7 seconds at 9.0 GB, and lintrs with native no-cycle finishes in 38.3 seconds at 5.0 GB."
        >
          {yTicks.map((gb) => (
            <g key={gb}>
              <line
                x1={margin.left}
                x2={margin.left + plotWidth}
                y1={y(gb * 1000)}
                y2={y(gb * 1000)}
                stroke="var(--plot-grid)"
                strokeWidth={1}
              />
              <text
                x={margin.left - 8}
                y={y(gb * 1000)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11.5}
                fill="var(--muted)"
              >
                {gb} GB
              </text>
            </g>
          ))}

          {xTicks.map((sec) => (
            <text
              key={sec}
              x={x(sec)}
              y={margin.top + plotHeight + 20}
              textAnchor="middle"
              fontSize={11.5}
              fill="var(--muted)"
            >
              {sec} s
            </text>
          ))}

          {scenarios.map((scenario) => {
            const pts = scenario.memoryTimeline!;
            const d = pts
              .map(
                ([sec, mb], index) =>
                  `${index === 0 ? "M" : "L"}${x(sec).toFixed(1)},${y(mb).toFixed(1)}`,
              )
              .join("");
            const last = pts[pts.length - 1];
            const endX = x(last[0]);
            const endY = y(last[1]);
            const isEslint = scenario.id === "eslint";
            return (
              <g key={scenario.id} className={`lintrs-role-${scenario.role}`}>
                <path
                  d={d}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={endX}
                  cy={endY}
                  r={3.8}
                  fill="var(--paper)"
                  stroke="currentColor"
                  strokeWidth={2}
                />
                <text
                  x={isEslint ? endX - 4 : endX + 9}
                  y={isEslint ? endY + 24 : endY}
                  textAnchor={isEslint ? "end" : "start"}
                  dominantBaseline="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="var(--ink)"
                >
                  {scenario.name} · {(scenario.wallMs!.median / 1000).toFixed(1)} s,{" "}
                  {formatGB(scenario.peakMemoryMB!.median)}
                </text>
              </g>
            );
          })}

          {hoverSec !== undefined && (
            <line
              x1={x(hoverSec)}
              x2={x(hoverSec)}
              y1={margin.top}
              y2={margin.top + plotHeight}
              stroke="var(--muted)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {hovered.map(
            ({ scenario, point }) =>
              point && (
                <g key={scenario.id} className={`lintrs-role-${scenario.role}`}>
                  <circle
                    cx={x(point[0])}
                    cy={y(point[1])}
                    r={4}
                    fill="currentColor"
                    stroke="var(--paper)"
                    strokeWidth={1.5}
                  />
                </g>
              ),
          )}

          <rect
            x={margin.left}
            y={margin.top}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            style={{ cursor: "crosshair" }}
            onMouseMove={onMove}
            onMouseLeave={() => setHoverSec(undefined)}
          />
        </svg>

        {hoverSec !== undefined && (
          <div
            className="lintrs-plot-tooltip"
            style={{
              left: `${(x(hoverSec) / width) * 100}%`,
              transform:
                x(hoverSec) > width * 0.56 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
            }}
          >
            <div className="lintrs-plot-tooltip-time">{hoverSec.toFixed(1)} s</div>
            {hovered.map(({ scenario, point }) => (
              <div className="lintrs-plot-tooltip-row" key={scenario.id}>
                <span
                  className={`lintrs-plot-swatch lintrs-role-${scenario.role}`}
                  style={{ background: "currentColor" }}
                />
                <span>{scenario.name}</span>
                <span className="lintrs-plot-tooltip-val">
                  {point
                    ? formatGB(point[1])
                    : `done at ${(scenario.wallMs!.median / 1000).toFixed(1)} s`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}

export function BenchmarkPlot() {
  const [metric, setMetric] = useState<MetricKey>("wallMs");
  const suites = benchData.suites as Suite[];

  return (
    <figure className="lintrs-plot">
      <style>{PLOT_STYLES}</style>
      <div className="lintrs-plot-header">
        <div>
          <p className="lintrs-plot-heading">
            {metric === "wallMs" ? "Wall time by suite" : "Peak memory by suite"}
          </p>
          <p className="lintrs-plot-sub">Median bar with min–max range ticks; shorter is better</p>
        </div>
        <div className="lintrs-plot-toggle" role="group" aria-label="Benchmark metric">
          <button
            type="button"
            aria-pressed={metric === "wallMs"}
            onClick={() => setMetric("wallMs")}
          >
            Wall time
          </button>
          <button
            type="button"
            aria-pressed={metric === "peakMemoryMB"}
            onClick={() => setMetric("peakMemoryMB")}
          >
            Peak memory
          </button>
        </div>
      </div>

      {suites.map((suite) => {
        const measured = suite.scenarios.filter((item) => !item.unsupported);
        const baseline = measured.find((item) => item.id === suite.baseline)!;
        const scaleMax = Math.max(...measured.map((item) => item[metric]!.max));
        const pct = (value: number) => `${Math.max(0.8, (value / scaleMax) * 100).toFixed(2)}%`;

        return (
          <div className="lintrs-suite" key={suite.id}>
            <p className="lintrs-suite-title">{suite.title}</p>
            <p className="lintrs-suite-meta">{suite.subtitle}</p>
            <ul className="lintrs-bars">
              {suite.scenarios.map((scenario) => {
                if (scenario.unsupported) {
                  return (
                    <li className="lintrs-bar-row" key={scenario.id}>
                      <span className="lintrs-bar-label">{scenario.name}</span>
                      <span className="lintrs-bar-unsupported">{scenario.unsupported}</span>
                    </li>
                  );
                }
                const stat = scenario[metric]!;
                const isBaseline = scenario.id === suite.baseline;
                const formatted =
                  metric === "wallMs" ? formatSeconds(stat.median) : formatMemory(stat.median);
                const rangeLabel =
                  metric === "wallMs"
                    ? `${formatSeconds(stat.min)}–${formatSeconds(stat.max)}`
                    : `${formatMemory(stat.min)}–${formatMemory(stat.max)}`;

                let delta = "baseline";
                if (!isBaseline) {
                  if (metric === "wallMs") {
                    const ratio = baseline.wallMs!.median / stat.median;
                    delta = `${ratio.toFixed(1)}× faster`;
                  } else {
                    const saved = Math.round(
                      (1 - stat.median / baseline.peakMemoryMB!.median) * 100,
                    );
                    delta = `−${saved}%`;
                  }
                }

                const whiskerLeft = (stat.min / scaleMax) * 100;
                const whiskerWidth = Math.max(0.6, ((stat.max - stat.min) / scaleMax) * 100);

                return (
                  <li
                    className={`lintrs-bar-row${isBaseline ? " is-baseline" : ""}`}
                    key={scenario.id}
                  >
                    <span className="lintrs-bar-label" title={scenario.name}>
                      {scenario.name}
                    </span>
                    <span
                      className={`lintrs-bar-lane lintrs-role-${scenario.role}`}
                      role="img"
                      aria-label={`${scenario.name}: median ${formatted} (range ${rangeLabel}), ${delta}`}
                      title={`Median ${formatted} · range ${rangeLabel}`}
                    >
                      <span className="lintrs-bar-track">
                        <span className="lintrs-bar-fill" style={{ width: pct(stat.median) }} />
                        <span
                          className="lintrs-bar-whisker"
                          style={{
                            left: `${whiskerLeft.toFixed(2)}%`,
                            width: `${whiskerWidth.toFixed(2)}%`,
                          }}
                        />
                      </span>
                    </span>
                    <span className="lintrs-bar-readout">
                      <span className="lintrs-bar-val">{formatted}</span>
                      <span className={`lintrs-bar-delta${isBaseline ? " is-neutral" : ""}`}>
                        {delta}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <p className="lintrs-plot-footnote">
        Measured on {benchData.machine.cpu} ({benchData.machine.cores} cores,{" "}
        {benchData.machine.memoryGB} GB) after warmup; source data in{" "}
        <code>docs/bench/results.json</code>.
      </p>
    </figure>
  );
}

const MONOREPO_RUNS: {
  id: string;
  name: string;
  role: Role;
  minutes: number;
  label: string;
  delta: string;
  deltaClass?: string;
  isBaseline?: boolean;
}[] = [
  {
    id: "eslint-oxlint",
    name: "ESLint + oxlint",
    role: "oxlint",
    minutes: 24,
    label: "~24 min",
    delta: "1.3× slower",
    deltaClass: " is-slower",
  },
  {
    id: "eslint",
    name: "ESLint",
    role: "baseline",
    minutes: 19,
    label: "19 min",
    delta: "baseline",
    deltaClass: " is-neutral",
    isBaseline: true,
  },
  {
    id: "lintrs",
    name: "lintrs",
    role: "lintrs-rust",
    minutes: 4,
    label: "4 min",
    delta: "4.8× faster",
  },
];

export function MonorepoPlot() {
  const maxMinutes = 24;

  return (
    <figure className="lintrs-plot">
      <style>{PLOT_STYLES}</style>
      <div className="lintrs-plot-header">
        <div>
          <p className="lintrs-plot-heading">Cold full-monorepo lint</p>
          <p className="lintrs-plot-sub">
            94,649 files (91,504 TS/JS + 3,145 GraphQL) · 18.3M lines of code
          </p>
        </div>
      </div>

      <ul className="lintrs-bars">
        {MONOREPO_RUNS.map((run) => {
          const widthPct = `${((run.minutes / maxMinutes) * 100).toFixed(2)}%`;
          return (
            <li className={`lintrs-bar-row${run.isBaseline ? " is-baseline" : ""}`} key={run.id}>
              <span className="lintrs-bar-label" title={run.name}>
                {run.name}
              </span>
              <span
                className={`lintrs-bar-lane lintrs-role-${run.role}`}
                role="img"
                aria-label={`${run.name}: ${run.label} (${run.delta})`}
              >
                <span className="lintrs-bar-track">
                  <span className="lintrs-bar-fill" style={{ width: widthPct }} />
                </span>
              </span>
              <span className="lintrs-bar-readout">
                <span className="lintrs-bar-val">{run.label}</span>
                <span className={`lintrs-bar-delta${run.deltaClass ?? ""}`}>{run.delta}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="lintrs-plot-footnote">
        The split setup ran oxlint on supported built-in rules plus ESLint for custom typed and
        GraphQL rules; <code>lintrs</code> runs the full <code>eslint.config.mjs</code> in one pass.
      </p>
    </figure>
  );
}
