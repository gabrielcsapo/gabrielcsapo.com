import { useId, useState } from "react";

// One continuous line through the places I've worked, drawn when the page opens.
// Clicking or focusing any stop along the path reveals what that chapter was about.
const DRAW_SECONDS = 2.6;
const DRAW_DELAY = 0.2;

const chapters = [
  {
    id: "ebay",
    name: "eBay",
    badge: "intern",
    ghostYear: "2014",
    years: "2014 – 2015",
    role: "Software Engineering Intern",
    place: "San Jose, CA",
    lead: "First trip west.",
    story:
      "Built and ran Be the Customer, an internal purchasing platform for employees, alongside two fellow interns—then kept operating it remotely after heading back east to finish school.",
    notes: ["Internal tools", "California ↔ New Jersey"],
  },
  {
    id: "paypal",
    name: "PayPal",
    ghostYear: "2015",
    years: "2015 – 2018",
    role: "Software Engineer",
    place: "San Jose, CA",
    lead: "Where platform work took hold.",
    story:
      "Started on guest checkout before moving into shared web infrastructure—building TypeScript and Node.js services (TyphonJS, KrakenJS), localization libraries, and CI/CD pipelines across PayPal.",
    notes: ["TypeScript & Node.js", "Localization", "CI/CD pipelines"],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    ghostYear: "2018",
    years: "2018 – 2025",
    role: "Staff Software Engineer · Flagship Infrastructure",
    place: "California & New York",
    lead: "Architecture for a thousand engineers.",
    story:
      "Designed a React Server Components router from scratch for LinkedIn.com and internal apps moving off Ember, and led client architecture for a multi-year, company-wide shift from REST to GraphQL.",
    notes: ["React Server Components", "REST → GraphQL", "1,000+ engineers"],
  },
  {
    id: "vanta",
    name: "Vanta",
    badge: "now",
    now: true,
    ghostYear: "2025",
    years: "2025 – Present",
    role: "Senior Software Engineer · Frontend Platform",
    place: "New York City area",
    lead: "Making 300 engineers faster.",
    story:
      "Built gqlts to drop GraphQL codegen from 90 seconds to 10 milliseconds (and trim ~40 MB from the bundle), created i18nts to localize 150,000 words of product copy, and brought Rust into monorepo checks to cut validation from two minutes to ten seconds.",
    notes: ["gqlts · 90s → 10ms", "i18nts · 150k words", "Rust monorepo tooling"],
  },
];

// The first dashed hop arcs cleanly above the left loop (PayPal's label sits below the line);
// the second nests beneath the right loop (LinkedIn and Vanta labels sit above), so nothing crosses.
const wide = {
  name: "wide",
  width: 1120,
  height: 232,
  start: [12, 156],
  d: [
    "M 12 156",
    "C 62 156, 102 140, 152 146",
    "C 202 152, 236 178, 282 168",
    "C 344 156, 338 98, 300 98",
    "C 260 98, 264 158, 346 158",
    "C 376 158, 402 148, 434 148",
    "C 486 148, 528 174, 592 168",
    "C 654 162, 698 134, 764 138",
    "C 814 141, 844 166, 894 160",
    "C 950 154, 948 104, 918 104",
    "C 886 104, 892 156, 954 154",
    "C 1004 152, 1042 138, 1090 138",
  ].join(" "),
  hops: [
    { d: "M 152 146 Q 293 2 434 148", label: "back east, then west again", lx: 293, ly: 58 },
    { d: "M 764 138 Q 927 230 1090 138", label: "west to east", lx: 927, ly: 204 },
  ],
  stops: [
    { id: "ebay", x: 152, y: 146, reach: 0.2 },
    { id: "paypal", x: 434, y: 148, below: true, reach: 0.46 },
    { id: "linkedin", x: 764, y: 138, reach: 0.62 },
    { id: "vanta", x: 1090, y: 138, anchor: "end", reach: 1 },
  ],
  node: 8.5,
  nameSize: 21,
  detailSize: 14.5,
};

const narrow = {
  name: "narrow",
  width: 350,
  height: 172,
  start: [6, 98],
  d: [
    "M 6 98",
    "C 19 98, 27 84, 42 86",
    "C 64 89, 72 106, 92 102",
    "C 110 98, 116 88, 132 90",
    "C 148 92, 154 108, 170 106",
    "C 198 102, 196 70, 180 70",
    "C 164 70, 166 98, 192 96",
    "C 206 95, 214 83, 228 82",
    "C 248 81, 258 100, 275 98",
    "C 295 96, 308 86, 326 86",
  ].join(" "),
  hops: [],
  stops: [
    { id: "ebay", x: 42, y: 86, below: true, reach: 0.21 },
    { id: "paypal", x: 132, y: 90, reach: 0.42 },
    { id: "linkedin", x: 228, y: 82, below: true, reach: 0.66 },
    { id: "vanta", x: 326, y: 86, anchor: "end", reach: 1 },
  ],
  node: 5.5,
  nameSize: 14.5,
  detailSize: 11.5,
};

const byId = Object.fromEntries(chapters.map((chapter) => [chapter.id, chapter]));

function Drawing({ drawing, selected, onSelect, baseId, onKeyDown }) {
  const { name, width, height, start, d, hops, stops, node, nameSize, detailSize } = drawing;
  const gap = nameSize * 0.58;
  const tieBottom = height;

  return (
    <svg
      className={`career-path career-path-${name}`}
      viewBox={`0 0 ${width} ${height}`}
      role="tablist"
      aria-label="Career chapters"
    >
      {hops.map((hop) => (
        <g key={hop.label} className="career-hop-group" aria-hidden="true">
          <path className="career-hop" d={hop.d} />
          <text className="career-hop-label" x={hop.lx} y={hop.ly} textAnchor="middle">
            {hop.label}
          </text>
        </g>
      ))}

      <path className="career-line" d={d} pathLength="1" aria-hidden="true" />
      <circle
        className="career-start"
        cx={start[0]}
        cy={start[1]}
        r={node * 0.58}
        aria-hidden="true"
      />

      {stops.map((stop) => {
        const chapter = byId[stop.id];
        const isActive = selected === stop.id;
        const radius = chapter.now ? node * 1.25 : node;
        const anchor = stop.anchor ?? "middle";
        const x = anchor === "end" ? stop.x + radius : stop.x;
        const nameY = stop.below
          ? stop.y + radius + gap + nameSize
          : stop.y - radius - gap - (chapter.badge ? detailSize * 1.38 : 0);
        const detailY = stop.below ? nameY + detailSize * 1.35 : stop.y - radius - gap;
        const tieStart = stop.below ? (chapter.badge ? detailY : nameY) + 10 : stop.y + radius + 10;

        return (
          <g
            key={stop.id}
            id={`${baseId}-${name}-tab-${stop.id}`}
            role="tab"
            tabIndex={isActive ? 0 : -1}
            aria-selected={isActive}
            aria-controls={`${baseId}-panel`}
            aria-label={`${chapter.name} (${chapter.years})`}
            className={`career-stop${isActive ? " is-active" : ""}`}
            style={{ "--reach": `${DRAW_DELAY + stop.reach * DRAW_SECONDS - 0.22}s` }}
            onClick={() => onSelect(stop.id)}
            onKeyDown={(event) => onKeyDown(event, name)}
          >
            {isActive && (
              <line
                className="career-tie"
                x1={stop.x}
                y1={tieStart}
                x2={stop.x}
                y2={tieBottom}
                aria-hidden="true"
              />
            )}
            <circle className="career-hit" cx={stop.x} cy={stop.y} r={Math.max(26, radius * 2.8)} />
            <circle
              className="career-halo"
              cx={stop.x}
              cy={stop.y}
              r={radius + (name === "wide" ? 8 : 5.5)}
            />
            <circle
              className={chapter.now ? "career-node career-node-now" : "career-node"}
              cx={stop.x}
              cy={stop.y}
              r={radius}
            />
            <text className="career-name" x={x} y={nameY} textAnchor={anchor} fontSize={nameSize}>
              {chapter.name}
            </text>
            {chapter.badge && (
              <text
                className="career-detail"
                x={x}
                y={detailY}
                textAnchor={anchor}
                fontSize={detailSize}
              >
                {chapter.badge}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function CareerPath() {
  const [selected, setSelected] = useState("vanta");
  const baseId = useId();
  const currentIndex = chapters.findIndex((chapter) => chapter.id === selected);
  const current = chapters[currentIndex] ?? chapters.at(-1);

  const stepBy = (delta, focusDrawing) => {
    const next = chapters[(currentIndex + delta + chapters.length) % chapters.length];
    setSelected(next.id);
    if (focusDrawing) {
      document.getElementById(`${baseId}-${focusDrawing}-tab-${next.id}`)?.focus();
    }
  };

  const onStopKeyDown = (event, drawingName) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      stepBy(event.key === "ArrowRight" ? 1 : -1, drawingName);
    }
  };

  return (
    <div
      className="career"
      style={{ "--draw": `${DRAW_SECONDS}s`, "--draw-delay": `${DRAW_DELAY}s` }}
    >
      <div className="career-header">
        <p className="kicker">The path so far</p>
      </div>

      <Drawing
        drawing={wide}
        selected={selected}
        onSelect={setSelected}
        baseId={baseId}
        onKeyDown={onStopKeyDown}
      />
      <Drawing
        drawing={narrow}
        selected={selected}
        onSelect={setSelected}
        baseId={baseId}
        onKeyDown={onStopKeyDown}
      />

      <div key={current.id} id={`${baseId}-panel`} role="tabpanel" className="career-card">
        <div className="career-meta">
          <p className="career-years">
            {current.years} · {current.place}
          </p>
          <h2 className="career-company">
            {current.name} <em>{current.lead}</em>
          </h2>
          <p className="career-role">{current.role}</p>
          <div className="career-ghost" aria-hidden="true">
            {current.ghostYear}
          </div>
        </div>
        <div className="career-body">
          <p className="career-story">{current.story}</p>
          <ul className="career-notes" aria-label="Highlights">
            {current.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
