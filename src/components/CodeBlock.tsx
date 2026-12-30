import React, { useEffect, useRef, useState } from "react";
import { Highlight, themes } from "prism-react-renderer";
import copy from "copy-text-to-clipboard";

import { useTheme } from "@components/ThemeProvider";

// Mermaid calls accTitle the diagram's accessible name.
function diagramCaption(source: string) {
  let chart = source;
  let title = "";
  let description = "";
  const front = chart.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (front) {
    const read = (key: string) =>
      front[1].match(new RegExp(`^${key}:\\s*(.+)\\s*$`, "m"))?.[1]?.replace(/^["']|["']$/g, "") ??
      "";
    title = read("title");
    description = read("description");
    if (description) {
      const kept = front[1]
        .split("\n")
        .filter((line) => !/^description:/.test(line))
        .join("\n")
        .trim();
      chart = kept ? chart.replace(front[0], `---\n${kept}\n---\n`) : chart.replace(front[0], "");
    }
  }
  const named = chart.match(/^\s*accTitle:\s*(.+)\s*$/m)?.[1] ?? "";
  const described = chart.match(/^\s*accDescr:\s*(.+)\s*$/m)?.[1] ?? "";
  const describedBlock = chart.match(/^\s*accDescr\s*\{([\s\S]*?)\n\}\s*$/m)?.[1] ?? "";
  return {
    title: title || named.trim(),
    description: description || described.trim() || describedBlock.trim(),
    chart,
  };
}

// ```mermaid fences in a post. The library draws the diagram; the post is the source.
function Diagram({ chart, theme }: { chart: string; theme: string }) {
  const caption = diagramCaption(chart);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let cancelled = false;
    const id = `diagram-${crypto.randomUUID()}`;
    (async () => {
      const { default: mermaid } = await import("mermaid");
      const style = getComputedStyle(document.documentElement);
      const pick = (name: string) => style.getPropertyValue(name).trim();
      const sans = pick("--sans") || "system-ui, sans-serif";
      const ink = pick("--ink");
      const paper = pick("--paper");
      const panel = pick("--panel");
      const muted = pick("--muted");
      const rule = pick("--rule");
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "antiscript",
        theme: "base",
        fontFamily: sans,
        themeVariables: {
          fontFamily: sans,
          fontSize: "14.5px",
          background: "transparent",
          darkMode: theme === "dark",
          primaryColor: paper,
          primaryTextColor: ink,
          primaryBorderColor: rule,
          secondaryColor: paper,
          secondaryTextColor: ink,
          secondaryBorderColor: rule,
          tertiaryColor: paper,
          tertiaryTextColor: ink,
          tertiaryBorderColor: rule,
          lineColor: muted,
          textColor: ink,
          nodeTextColor: ink,
          mainBkg: paper,
          nodeBorder: rule,
          clusterBkg: panel,
          clusterBorder: rule,
          titleColor: muted,
          edgeLabelBackground: paper,
          arrowheadColor: muted,
          defaultLinkColor: muted,
        },
        flowchart: {
          curve: "basis",
          padding: 14,
          nodeSpacing: 24,
          rankSpacing: 36,
          htmlLabels: false,
          wrappingWidth: 185,
          diagramPadding: 10,
        },
      });
      const { svg } = await mermaid.render(id, caption.chart);
      if (cancelled) return;
      node.innerHTML = svg;
      const drawn = node.querySelector("svg");
      const box = drawn?.viewBox.baseVal;
      if (drawn && box && box.width > 0) {
        drawn.setAttribute("width", String(Math.ceil(box.width)));
        drawn.removeAttribute("height");
        drawn.style.maxWidth = "100%";
        drawn.style.background = "transparent";
      }
      for (const rect of node.querySelectorAll(".node rect")) {
        if (!rect.hasAttribute("rx")) {
          rect.setAttribute("rx", "8");
          rect.setAttribute("ry", "8");
        }
      }
      for (const shaped of node.querySelectorAll("[filter]")) {
        shaped.removeAttribute("filter");
      }
    })().catch((error: unknown) => {
      if (!cancelled) {
        node.textContent = error instanceof Error ? error.message : "Could not draw this diagram.";
      }
    });
    return () => {
      cancelled = true;
      document.getElementById(id)?.remove();
    };
  }, [caption.chart, theme]);
  const label = [caption.title, caption.description].filter(Boolean).join(". ");
  return (
    <figure className="diagram" aria-label={label || undefined}>
      {caption.title && (
        <figcaption>
          <span className="diagram-title">{caption.title}</span>
        </figcaption>
      )}
      <div ref={host} />
    </figure>
  );
}

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  return (
    <button
      className="code-copy"
      onClick={() => {
        copy(code);
        setCopied(true);
        window.clearTimeout(timeout.current);
        timeout.current = window.setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

type DiagnosticKind = "error" | "warn";

interface LineDiagnostic {
  kind: DiagnosticKind;
  startCol: number;
  endCol: number;
  message: string;
}

interface ParsedCode {
  cleanCode: string;
  cleanLines: string[];
  focusedLines: Set<number>;
  diagnostics: Map<number, LineDiagnostic[]>;
}

const FOCUS_START_RE = /^\s*(?:\/\/|#)\s*@focus-start\s*$/;
const FOCUS_END_RE = /^\s*(?:\/\/|#)\s*@focus-end\s*$/;
const FOCUS_NEXT_RE = /^\s*(?:\/\/|#)\s*@focus-next\s*$/;
const TRAILING_FOCUS_RE = /\s+(?:\/\/|#)\s*@focus\s*$/;
const DIRECTIVE_DIAG_RE = /^\s*(?:\/\/|#)\s*@(error|warn):\s*(.+?)\s*\|\s*(.+?)\s*$/;
const POINTER_DIAG_RE = /^(\s*(?:\/\/|#)\s*)([~^]+)\s+(.+?)\s*$/;

function parseAnnotatedCode(source: string): ParsedCode {
  const rawLines = source.split(/\r?\n/);
  const cleanLines: string[] = [];
  const focusedLines = new Set<number>();
  const diagnostics = new Map<number, LineDiagnostic[]>();
  let inFocus = false;
  let focusNext = false;

  const pushDiagnostic = (lineIdx: number, diag: LineDiagnostic) => {
    const list = diagnostics.get(lineIdx) ?? [];
    list.push(diag);
    diagnostics.set(lineIdx, list);
  };

  for (const rawLine of rawLines) {
    if (FOCUS_START_RE.test(rawLine)) {
      inFocus = true;
      continue;
    }
    if (FOCUS_END_RE.test(rawLine)) {
      inFocus = false;
      continue;
    }
    if (FOCUS_NEXT_RE.test(rawLine)) {
      focusNext = true;
      continue;
    }

    const diagMatch = rawLine.match(DIRECTIVE_DIAG_RE);
    if (diagMatch && cleanLines.length > 0) {
      const lineIdx = cleanLines.length - 1;
      const prevLine = cleanLines[lineIdx];
      const kind = diagMatch[1] as DiagnosticKind;
      const target = diagMatch[2];
      const message = diagMatch[3];
      let startCol = target !== "*" ? prevLine.indexOf(target) : -1;
      let endCol = startCol >= 0 ? startCol + target.length : prevLine.trimEnd().length;
      if (startCol < 0) {
        const firstNonSpace = prevLine.search(/\S/);
        startCol = firstNonSpace >= 0 ? firstNonSpace : 0;
      }
      pushDiagnostic(lineIdx, { kind, startCol, endCol, message });
      continue;
    }

    const ptrMatch = rawLine.match(POINTER_DIAG_RE);
    if (ptrMatch && cleanLines.length > 0) {
      const lineIdx = cleanLines.length - 1;
      const prevLine = cleanLines[lineIdx];
      const startCol = ptrMatch[1].length;
      const endCol = Math.min(prevLine.length, startCol + ptrMatch[2].length);
      if (startCol < prevLine.length && endCol > startCol) {
        pushDiagnostic(lineIdx, { kind: "error", startCol, endCol, message: ptrMatch[3] });
        continue;
      }
    }

    const hasTrailingFocus = TRAILING_FOCUS_RE.test(rawLine);
    const lineText = hasTrailingFocus ? rawLine.replace(TRAILING_FOCUS_RE, "") : rawLine;
    const lineIdx = cleanLines.length;
    cleanLines.push(lineText);
    if (inFocus || focusNext || hasTrailingFocus) {
      focusedLines.add(lineIdx);
    }
    focusNext = false;
  }

  return {
    cleanCode: cleanLines.join("\n"),
    cleanLines,
    focusedLines,
    diagnostics,
  };
}

function renderLineWithSpans<T extends { content: string; types: string[]; empty?: boolean }>(
  lineTokens: T[],
  diags: LineDiagnostic[],
  getTokenProps: (input: { token: T }) => Record<string, unknown>,
) {
  const totalLen = lineTokens.reduce((sum, token) => sum + token.content.length, 0);
  const spans = diags
    .map((d) => ({
      kind: d.kind,
      startCol: Math.max(0, Math.min(totalLen, d.startCol)),
      endCol: Math.max(0, Math.min(totalLen, d.endCol)),
    }))
    .filter((d) => d.endCol > d.startCol)
    .sort((a, b) => a.startCol - b.startCol);

  if (!spans.length || totalLen === 0) {
    return lineTokens.map((token, key) => <span key={key} {...getTokenProps({ token })} />);
  }

  const cuts = Array.from(
    new Set([0, totalLen, ...spans.flatMap((span) => [span.startCol, span.endCol])]),
  ).sort((a, b) => a - b);

  return cuts.slice(0, -1).map((segStart, segIdx) => {
    const segEnd = cuts[segIdx + 1];
    const active = spans.find((span) => segStart >= span.startCol && segEnd <= span.endCol);
    const pieces: T[] = [];
    let offset = 0;
    for (const token of lineTokens) {
      const tStart = offset;
      const tEnd = offset + token.content.length;
      offset = tEnd;
      const overlapStart = Math.max(tStart, segStart);
      const overlapEnd = Math.min(tEnd, segEnd);
      if (overlapEnd > overlapStart) {
        pieces.push({
          ...token,
          content: token.content.slice(overlapStart - tStart, overlapEnd - tStart),
        });
      }
    }
    const rendered = pieces.map((piece, pIdx) => (
      <span key={pIdx} {...getTokenProps({ token: piece })} />
    ));
    if (!active) {
      return <React.Fragment key={segIdx}>{rendered}</React.Fragment>;
    }
    const cls = active.kind === "warn" ? "code-warn-span" : "code-error-span";
    return (
      <span key={segIdx} className={cls}>
        {rendered}
      </span>
    );
  });
}

export default function CodeBlock(props) {
  const { children, code, language = "", title } = props;
  const { theme } = useTheme();
  const source = [code ?? children].flat().join("").trim();
  if (language.replace(/^language-/, "") === "mermaid") {
    return <Diagram chart={source} theme={theme} />;
  }

  const parsed = parseAnnotatedCode(source);

  return (
    <div className="code-block">
      {title && <div className="code-title">{title}</div>}
      <CopyButton code={parsed.cleanCode} />
      <Highlight
        language={language.replace("language-", "")}
        theme={theme === "dark" ? themes.oneDark : themes.oneLight}
        code={parsed.cleanCode}
      >
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre>
            <div className="code-lines">
              {tokens.map((line, i) => {
                const lineProps = getLineProps({ line });
                const isFocused = parsed.focusedLines.has(i);
                const isFocusedFirst = isFocused && !parsed.focusedLines.has(i - 1);
                const isFocusedLast = isFocused && !parsed.focusedLines.has(i + 1);
                const lineClass = [
                  lineProps.className,
                  "code-line",
                  isFocused ? "is-focused" : "",
                  isFocusedFirst ? "is-focused-first" : "",
                  isFocusedLast ? "is-focused-last" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                const lineDiags = parsed.diagnostics.get(i);
                const indentCols = parsed.cleanLines[i]?.match(/^\s*/)?.[0].length ?? 0;

                return (
                  <React.Fragment key={i}>
                    <div {...lineProps} className={lineClass}>
                      {lineDiags
                        ? renderLineWithSpans(line, lineDiags, getTokenProps)
                        : line.map((token, key) => (
                            <span key={key} {...getTokenProps({ token })} />
                          ))}
                    </div>
                    {lineDiags?.map((diag, dIdx) => (
                      <div
                        key={dIdx}
                        className={`code-diagnostic${diag.kind === "warn" ? " is-warn" : ""}`}
                        style={{ "--diag-indent": `${indentCols}ch` } as React.CSSProperties}
                        role="note"
                      >
                        {diag.message}
                      </div>
                    ))}
                  </React.Fragment>
                );
              })}
            </div>
          </pre>
        )}
      </Highlight>
    </div>
  );
}
