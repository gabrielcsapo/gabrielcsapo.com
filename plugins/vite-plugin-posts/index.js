import fs from "node:fs";
import { fileURLToPath } from "node:url";
import fastGlob from "fast-glob";
import matter from "gray-matter";
import MiniSearch from "minisearch";

import { getFrontMatter } from "../common/index.js";

const LIST = "virtual:posts";
const RECENT = "virtual:posts-recent";
const SEARCH = "virtual:posts-search";
const modules = [LIST, RECENT, SEARCH];
const COVER = "?w=320;440;576;880;1200;1600&withoutEnlargement&format=webp&quality=68&as=picture";

// Posts without a photo of their own take these in turn, oldest post first, so that adding a
// post never changes the cover of an earlier one.
const spareDir = fileURLToPath(new URL("../../src/assets/covers", import.meta.url));

function lendCovers(posts) {
  const spares = fastGlob.sync("*.jpg", { absolute: true, cwd: spareDir }).sort();
  const bare = posts.filter(({ cover }) => !cover || !fs.existsSync(cover)).reverse();
  bare.forEach((post, index) => (post.cover = spares[index % spares.length]));
  return posts;
}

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
      // Spaces only: matching line breaks here would join a heading to the paragraph above it.
      .replace(/^ {0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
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
  const text = excerpt?.trim() || paragraphs.find((p) => p.length > 40) || paragraphs[0] || "";
  if (text.length <= limit) return text;
  return text.slice(0, text.lastIndexOf(" ", limit)).replace(/[\s,;:.–-]+$/, "") + "…";
}

function readPosts(postsDir) {
  const all = fastGlob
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
        // The cover photo's own file, without the sizes the front matter helper asks for.
        cover: frontMatter.image?.replace(/\?.*$/, ""),
        excerpt: frontMatter.excerpt,
        sections: frontMatter.sections,
        summary: summarize(paragraphs, data.excerpt),
        minutes: Math.ceil(frontMatter.readingTime.minutes),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  return lendCovers(all);
}

// Index the body and tags, but only store what the result list displays.
// MiniSearch serializes the term frequencies without the original prose.
function searchModule(all) {
  const options = {
    idField: "slug",
    fields: ["name", "topic", "tags", "summary", "text"],
    storeFields: ["name", "topic", "date", "summary"],
  };
  const index = new MiniSearch(options);
  index.addAll(all.map((post) => ({ ...post, tags: post.tags.join(" ") })));
  const serialized = JSON.stringify(index);
  return `export const options = ${JSON.stringify(options)};
          export const data = ${JSON.stringify(serialized)};`;
}

export function posts({ postsDir }) {
  return {
    name: "vite-plugin-posts",
    resolveId(id) {
      if (modules.includes(id)) return "\0" + id;
    },
    load(id) {
      if (!id.startsWith("\0") || !modules.includes(id.slice(1))) return;
      const all = readPosts(postsDir);
      if (id === "\0" + SEARCH) return searchModule(all);
      if (id === "\0" + RECENT) {
        const recent = all.slice(0, 5).map(({ slug, name, topic, date, summary }) => ({
          id: slug,
          name,
          topic,
          date,
          summary,
        }));
        return `export default ${JSON.stringify(recent)};`;
      }
      const imports = all.map(
        ({ file, cover }, i) =>
          `import Body${i} from ${JSON.stringify(file)};
         import cover${i} from ${JSON.stringify(cover + COVER)};`,
      );
      const entries = all.map(
        ({ slug, name, topic, title, date, minutes, excerpt, sections }, i) =>
          `{ ...${JSON.stringify({ slug, name, topic, title, date, minutes, excerpt, sections })}, Body: Body${i}, cover: cover${i} }`,
      );
      return `${imports.join("\n")}\nexport const posts = [${entries.join(",\n")}];`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(postsDir) || !file.endsWith(".mdx")) return;
      for (const id of modules) {
        const module = server.moduleGraph.getModuleById("\0" + id);
        if (module) server.moduleGraph.invalidateModule(module);
      }
      server.ws.send({ type: "full-reload" });
    },
    // Vite resolves existing routes to .html first. Match GitHub Pages on
    // missing routes so the custom 404 can also be tested in pnpm preview.
    configurePreviewServer(server) {
      return () => {
        const dir = server.config.build.outDir;
        server.middlewares.use((req, res, next) => {
          const pathname = req.url.split("?")[0];
          if (
            !req.headers.accept?.includes("text/html") ||
            (/^\/[\w-]+\.html$/.test(pathname) && fs.existsSync(dir + pathname))
          )
            return next();
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(fs.readFileSync(`${dir}/404.html`));
        });
      };
    },
    // Serve the same HTML as production, using Vite's live module graph.
    configureServer(server) {
      return () => {
        server.middlewares.use(async (req, res, next) => {
          const pathname = new URL(req.url, "http://localhost").pathname;
          if (!/^\/[\w-]*(?:\.html|\/)?$/.test(pathname)) return next();
          const slug = pathname
            .slice(1)
            .replace(/(\.html|\/)$/, "")
            .replace(/^index$/, "");
          try {
            const { pages, render } = await server.ssrLoadModule("/src/render.jsx");
            const template = await server.transformIndexHtml(
              req.url,
              fs.readFileSync("index.html", "utf8"),
            );
            res.statusCode = pages.has(slug) ? 200 : 404;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(render(template, slug));
          } catch (error) {
            next(error);
          }
        });
      };
    },
  };
}
