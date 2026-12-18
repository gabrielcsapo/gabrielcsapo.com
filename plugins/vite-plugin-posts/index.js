import fs from "node:fs";
import fastGlob from "fast-glob";
import matter from "gray-matter";

import { getFrontMatter } from "../common/index.js";

const LIST = "virtual:posts";
const SEARCH = "virtual:posts-search";

// Most titles start with their subject, as in "Arduino - Weather Station". Lists read better
// with the subject set aside; a post without one takes its subject from its first tag.
function splitTitle(title, tags = []) {
  const [, topic, name] = title.match(/^(\w+) - (.+)$/) ?? [];
  return topic ? { topic, name } : { topic: tags[0] ?? "Notes", name: title };
}

// The words of a post as a reader sees them: no code, tables, markup, links or addresses.
function plainText(content) {
  return (
    content
      .replace(/^```[\s\S]*?^```/gm, "")
      .replace(/<CodeBlock[\s\S]*?<\/CodeBlock>/g, "")
      .replace(/^(import|export) .*$/gm, "")
      .replace(/^:::.*$/gm, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/<[^>]+>/g, "")
      .replace(/\{[^}]*\}/g, "")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
      // Tables read as runs of numbers and marks once their lines are gone, so they are left out.
      .replace(/^\s*\|.*$/gm, "")
      .replace(/[*_`~]/g, " ")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter(Boolean)
  );
}

// A sentence or two to stand in for the post: its own excerpt if it has one, otherwise the
// opening of its first real paragraph, cut at a word.
function summarize(paragraphs, excerpt, limit = 170) {
  const text = excerpt?.trim() || paragraphs.find((p) => p.length > 60) || paragraphs[0] || "";
  if (text.length <= limit) return text;
  return text.slice(0, text.lastIndexOf(" ", limit)).replace(/[\s,;:.–-]+$/, "") + "…";
}

function readPosts(postsDir) {
  return fastGlob
    .sync("**/*.mdx", { absolute: true, cwd: postsDir })
    .map((file) => {
      const frontMatter = getFrontMatter(file);
      // The excerpt the post wrote itself, not the one guessed for posts without one.
      const { content, data } = matter(fs.readFileSync(file, "utf8"));
      const paragraphs = plainText(content);
      const tags = frontMatter.tags ?? [];
      return {
        file,
        text: paragraphs.join(" "),
        slug: frontMatter.slug.split("/").filter(Boolean).pop(),
        title: frontMatter.title,
        ...splitTitle(frontMatter.title, tags),
        tags,
        date: new Date(frontMatter.date).toISOString(),
        excerpt: frontMatter.excerpt,
        summary: summarize(paragraphs, data.excerpt),
        minutes: Math.ceil(frontMatter.readingTime.minutes),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

// Exposes two modules, both made when the site is built so nothing is looked up at runtime:
// - `virtual:posts`, a small list describing every post, newest first, and a loader per post
//   so each one is only downloaded when it is opened;
// - `virtual:posts-search`, the plain text of every post, which the blog's search loads
//   the first time it is needed.
export function posts({ postsDir }) {
  return {
    name: "vite-plugin-posts",
    resolveId(id) {
      if (id === LIST || id === SEARCH) return "\0" + id;
    },
    load(id) {
      if (id === "\0" + SEARCH) {
        const texts = Object.fromEntries(readPosts(postsDir).map(({ slug, text }) => [slug, text]));
        return `export default ${JSON.stringify(texts)};\n`;
      }
      if (id !== "\0" + LIST) return;
      const all = readPosts(postsDir);
      const list = all.map(({ file: _file, text: _text, ...post }) => post);
      const loaders = all
        .map(({ slug, file }) => `${JSON.stringify(slug)}: () => import(${JSON.stringify(file)}),`)
        .join("\n");
      return `export const posts = ${JSON.stringify(list)};\nexport const loaders = {\n${loaders}\n};\n`;
    },
    // Editing a post changes the list and the search text, not only the post itself.
    handleHotUpdate({ file, server, modules }) {
      if (!file.startsWith(postsDir) || !file.endsWith(".mdx")) return;
      const lists = [LIST, SEARCH]
        .map((id) => server.moduleGraph.getModuleById("\0" + id))
        .filter(Boolean);
      for (const module of lists) server.moduleGraph.invalidateModule(module);
      return [...modules, ...lists];
    },
    // GitHub Pages answers 404 for any address without a file, even when the app can
    // show it, so /posts and every post get their own copy of the app's page.
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const { source } = bundle["index.html"];
        for (const page of ["posts", ...readPosts(postsDir).map((post) => post.slug)]) {
          this.emitFile({ type: "asset", fileName: `${page}.html`, source });
        }
      },
    },
  };
}
