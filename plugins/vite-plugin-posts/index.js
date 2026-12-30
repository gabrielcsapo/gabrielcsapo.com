import fs from "node:fs";
import fastGlob from "fast-glob";
import matter from "gray-matter";

import { getFrontMatter } from "../common/index.js";

const virtualModuleId = "virtual:posts";
const resolvedVirtualModuleId = "\0" + virtualModuleId;

const MAX_RELATED = 3;
const MIN_RELATED_SCORE = 0.14;

const STOP_WORDS = new Set([
  "about",
  "after",
  "all",
  "also",
  "and",
  "any",
  "are",
  "back",
  "because",
  "been",
  "before",
  "being",
  "between",
  "both",
  "build",
  "building",
  "built",
  "but",
  "came",
  "can",
  "code",
  "come",
  "comes",
  "could",
  "down",
  "each",
  "even",
  "every",
  "example",
  "examples",
  "file",
  "files",
  "first",
  "for",
  "from",
  "gave",
  "get",
  "gets",
  "give",
  "given",
  "gives",
  "got",
  "had",
  "has",
  "have",
  "here",
  "how",
  "into",
  "its",
  "just",
  "keep",
  "keeps",
  "kept",
  "last",
  "let",
  "lets",
  "like",
  "line",
  "lines",
  "look",
  "looked",
  "looks",
  "made",
  "make",
  "makes",
  "many",
  "may",
  "might",
  "more",
  "most",
  "much",
  "must",
  "need",
  "needed",
  "needs",
  "new",
  "next",
  "not",
  "off",
  "one",
  "only",
  "other",
  "our",
  "out",
  "over",
  "part",
  "post",
  "posts",
  "project",
  "projects",
  "put",
  "puts",
  "read",
  "reading",
  "reads",
  "run",
  "running",
  "runs",
  "same",
  "section",
  "see",
  "series",
  "set",
  "sets",
  "should",
  "some",
  "still",
  "such",
  "take",
  "taken",
  "takes",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "time",
  "took",
  "two",
  "under",
  "use",
  "used",
  "using",
  "very",
  "want",
  "wanted",
  "wants",
  "was",
  "way",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "why",
  "will",
  "with",
  "work",
  "working",
  "works",
  "would",
  "write",
  "writes",
  "written",
  "wrote",
  "you",
  "your",
]);

// `series: gqlts` is the name. A mapping can also carry a title and a description.
function seriesName(series) {
  if (series && typeof series === "object") return series.name || "";
  return series || "";
}

function seriesField(frontMatter, key, flatKey) {
  const series = frontMatter.series;
  if (series && typeof series === "object" && series[key]) return series[key];
  return frontMatter[flatKey] || "";
}

function normalizeSlug(slug = "") {
  return String(slug).split("/").filter(Boolean).pop() || "";
}

function normalizeTag(tag) {
  return String(tag)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^gyp21p$/, "gy21p");
}

function tokenize(text) {
  const prose = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^import\s+.*$/gm, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\]\(([^)]*)\)/g, "] ")
    .replace(/<[^>]+>/g, " ");
  return (prose.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) || []).filter(
    (word) => !STOP_WORDS.has(word),
  );
}

function extractInternalLinks(content, knownSlugs) {
  const links = new Set();
  for (const match of content.matchAll(/\]\(\/([a-z0-9-]+)(?:#[^)]*)?\)/gi)) {
    if (knownSlugs.has(match[1])) links.add(match[1]);
  }
  for (const match of content.matchAll(/\]\(\.\.\/\d{4}-\d{2}-\d{2}-([^/#?]+)\//gi)) {
    if (knownSlugs.has(match[1])) links.add(match[1]);
  }
  return links;
}

function cosine(vecA, normA, vecB, normB) {
  if (!vecA.size || !vecB.size) return 0;
  let dot = 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [key, weight] of smaller) {
    const other = larger.get(key);
    if (other) dot += weight * other;
  }
  return dot / (normA * normB);
}

function attachRelated(entries) {
  const count = entries.length;
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const knownSlugs = new Set(bySlug.keys());
  const tagDf = new Map();
  const docDf = new Map();

  const signals = new Map();
  for (const entry of entries) {
    const { content } = matter(fs.readFileSync(entry.file, "utf8"));
    const tags = new Set(entry.tags.map(normalizeTag).filter(Boolean));
    for (const tag of tags) tagDf.set(tag, (tagDf.get(tag) || 0) + 1);

    const tf = new Map();
    const header = `${entry.name || ""} ${entry.title || ""} ${entry.description || ""} ${entry.tags.join(" ")}`;
    for (const term of tokenize(header)) tf.set(term, (tf.get(term) || 0) + 3);
    for (const term of tokenize(content)) tf.set(term, (tf.get(term) || 0) + 1);
    for (const term of tf.keys()) docDf.set(term, (docDf.get(term) || 0) + 1);

    signals.set(entry.slug, {
      tags,
      tf,
      links: extractInternalLinks(content, knownSlugs),
    });
  }

  for (const signal of signals.values()) {
    const vec = new Map();
    let norm = 0;
    for (const [term, freq] of signal.tf) {
      const df = docDf.get(term) || 1;
      if (df > count * 0.7) continue;
      const weight = (1 + Math.log(freq)) * (Math.log((count + 1) / (df + 1)) + 1);
      vec.set(term, weight);
      norm += weight * weight;
    }
    signal.vec = vec;
    signal.norm = Math.sqrt(norm) || 1;

    const tagVec = new Map();
    let tagNorm = 0;
    for (const tag of signal.tags) {
      const df = tagDf.get(tag) || 1;
      const weight = Math.log((count + 1) / (df + 1)) + 1;
      tagVec.set(tag, weight);
      tagNorm += weight * weight;
    }
    signal.tagVec = tagVec;
    signal.tagNorm = Math.sqrt(tagNorm) || 1;
  }

  const seriesLeads = new Map();
  for (const entry of entries) {
    if (!entry.series) continue;
    const current = seriesLeads.get(entry.series);
    if (!current || entry.order < current.order) seriesLeads.set(entry.series, entry);
  }

  function scorePair(slugA, slugB) {
    const a = signals.get(slugA);
    const b = signals.get(slugB);
    const textSim = cosine(a.vec, a.norm, b.vec, b.norm);
    const tagSim = cosine(a.tagVec, a.tagNorm, b.tagVec, b.tagNorm);
    const linked = a.links.has(slugB) || b.links.has(slugA) ? 0.2 : 0;
    return textSim + 0.35 * tagSim + linked;
  }

  for (const entry of entries) {
    if (Array.isArray(entry.pinnedRelated) && entry.pinnedRelated.length === 0) {
      entry.related = [];
      continue;
    }

    const picked = [];
    const seenGroups = new Set();
    const addCandidate = (candidate) => {
      if (!candidate || candidate.slug === entry.slug) return;
      if (entry.series && candidate.series === entry.series) return;
      const groupKey = candidate.series ? `series:${candidate.series}` : `post:${candidate.slug}`;
      if (seenGroups.has(groupKey)) return;
      seenGroups.add(groupKey);
      picked.push(candidate.slug);
    };

    if (Array.isArray(entry.pinnedRelated)) {
      for (const rawSlug of entry.pinnedRelated) {
        addCandidate(bySlug.get(normalizeSlug(rawSlug)));
        if (picked.length >= MAX_RELATED) break;
      }
    }

    if (picked.length < MAX_RELATED) {
      const ownLead = entry.series ? seriesLeads.get(entry.series) : null;
      const grouped = new Map();
      for (const candidate of entries) {
        if (candidate.slug === entry.slug) continue;
        if (entry.series && candidate.series === entry.series) continue;
        const direct = scorePair(entry.slug, candidate.slug);
        const viaSeries =
          ownLead && ownLead.slug !== entry.slug
            ? 0.85 * scorePair(ownLead.slug, candidate.slug)
            : 0;
        const score = Math.max(direct, viaSeries);
        const groupKey = candidate.series ? `series:${candidate.series}` : `post:${candidate.slug}`;
        const existing = grouped.get(groupKey);
        if (!existing) {
          grouped.set(groupKey, {
            post: candidate.series ? seriesLeads.get(candidate.series) : candidate,
            score,
          });
        } else if (score > existing.score) {
          existing.score = score;
        }
      }

      const ranked = [...grouped.values()]
        .filter((item) => item.score >= MIN_RELATED_SCORE)
        .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date));

      for (const item of ranked) {
        addCandidate(item.post);
        if (picked.length >= MAX_RELATED) break;
      }
    }

    entry.related = picked;
  }
}

function stripInlineMarkdown(raw) {
  return String(raw)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function slugifyHeadingText(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function extractHeadings(filePath) {
  const { content } = matter(fs.readFileSync(filePath, "utf8"));
  const headings = [];
  const counts = new Map();
  let fence = null;

  for (const line of content.split(/\r?\n/)) {
    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!fence) fence = marker;
      else if (fence === marker) fence = null;
      continue;
    }
    if (fence) continue;

    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*$/);
    if (!match) continue;
    const depth = match[1].length;
    const text = stripInlineMarkdown(match[2]);
    const base = slugifyHeadingText(text);
    if (!text || !base) continue;
    const seen = counts.get(base) || 0;
    counts.set(base, seen + 1);
    const id = seen === 0 ? base : `${base}-${seen + 1}`;
    headings.push({ depth, text, id });
  }

  return headings;
}

function readPosts(postsDir) {
  const entries = fastGlob
    .sync("**/*.mdx", { absolute: true, cwd: postsDir })
    .map((file) => {
      const frontMatter = getFrontMatter(file);
      return {
        file,
        slug: normalizeSlug(frontMatter.slug),
        name: frontMatter.name,
        title: frontMatter.title,
        date: new Date(frontMatter.date).toISOString(),
        excerpt: frontMatter.excerpt,
        description: frontMatter.description,
        tags: Array.isArray(frontMatter.tags) ? frontMatter.tags : [],
        headings: extractHeadings(file),
        pinnedRelated: Array.isArray(frontMatter.related) ? frontMatter.related : undefined,
        series: seriesName(frontMatter.series),
        seriesTitle: seriesField(frontMatter, "title", "seriesTitle"),
        seriesDescription: seriesField(frontMatter, "description", "seriesDescription"),
        order: frontMatter.order ?? 0,
        minutes: Math.ceil(frontMatter.readingTime.minutes),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  attachRelated(entries);
  return entries.map(({ pinnedRelated, ...entry }) => entry);
}

// Exposes `virtual:posts`: a small list describing every post, newest first,
// and a loader per post so each one is only downloaded when it is opened.
export function posts({ postsDir }) {
  return {
    name: "vite-plugin-posts",
    configureServer(server) {
      server.watcher.add(postsDir);
      const reload = (file) => {
        if (!file.endsWith(".mdx")) return;
        const mod = server.moduleGraph.getModuleById(resolvedVirtualModuleId);
        if (mod) server.reloadModule(mod);
      };
      server.watcher.on("add", reload);
      server.watcher.on("change", reload);
      server.watcher.on("unlink", reload);
    },
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return;
      const all = readPosts(postsDir);
      const list = all.map(({ file, ...post }) => post);
      const loaders = all
        .map(({ slug, file }) => `${JSON.stringify(slug)}: () => import(${JSON.stringify(file)}),`)
        .join("\n");
      return `export const posts = ${JSON.stringify(list)};\nexport const loaders = {\n${loaders}\n};\n`;
    },
    // GitHub Pages answers 404 for any address without a file, even when the app can
    // show it, so /posts and every post get their own copy of the app's page.
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const { source } = bundle["index.html"];
        for (const page of [
          "posts",
          "generate-the-file-you-changed",
          ...readPosts(postsDir).map((post) => post.slug),
        ]) {
          this.emitFile({ type: "asset", fileName: `${page}.html`, source });
        }
      },
    },
  };
}
