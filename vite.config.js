import { defineConfig } from "vite";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@mdx-js/rollup";
import { imagetools } from "vite-imagetools";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkFrontmatter from "remark-frontmatter";
import remarkImageImport from "./plugins/remark-image-import/index.js";
import remarkAdmonitions from "./plugins/remark-admonitions/index.js";
import { animatedImages } from "./plugins/vite-plugin-animated/index.js";
import { remarkSections } from "./plugins/common/index.js";
import { posts } from "./plugins/vite-plugin-posts/index.js";

// The header links to the writing in `posts/`, published at /posts.
export default defineConfig({
  appType: "mpa",
  esbuild: { jsx: "automatic" },
  plugins: [
    tailwindcss(),
    mdx({
      remarkPlugins: [
        remarkGfm,
        remarkDirective,
        remarkFrontmatter,
        remarkSections,
        remarkImageImport,
        remarkAdmonitions,
      ],
    }),
    posts({ postsDir: path.resolve(import.meta.dirname, "posts") }),
    animatedImages(),
    imagetools({
      exclude: ["public/**/*", /\?(animated|video)$/],
      defaultDirectives(url) {
        if (url.searchParams.has("url")) return new URLSearchParams();
        if (!url.search) {
          return new URLSearchParams(
            "w=360;540;760;1080;1600&withoutEnlargement&format=webp&quality=76&as=picture",
          );
        }
        return new URLSearchParams();
      },
    }),
    ViteImageOptimizer({
      test: /\.(jpe?g|png)$/i,
      exclude: /^assets\//,
      includePublic: true,
      logStats: false,
      png: { quality: 82, compressionLevel: 9 },
      jpeg: { quality: 82, mozjpeg: true },
      jpg: { quality: 82, mozjpeg: true },
    }),
  ],
  resolve: {
    alias: {
      "@components": path.resolve(import.meta.dirname, "src/components"),
      "@utils": path.resolve(import.meta.dirname, "src/utils"),
    },
  },
  build: { outDir: "dist" },
});
