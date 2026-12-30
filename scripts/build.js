import { cp, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";

// Build the browser scripts and stylesheet first. The second build runs in Node
// so the MDX, React and Prism never become browser dependencies.
await build();
await build({
  build: {
    ssr: "src/render.jsx",
    outDir: "dist-ssr",
    ssrEmitAssets: true,
    copyPublicDir: false,
    reportCompressedSize: false,
  },
});

const { pages, render } = await import("../dist-ssr/render.js");
const template = await readFile("dist/index.html", "utf8");
await cp("dist-ssr/assets", "dist/assets", { recursive: true });
for (const slug of pages.keys()) {
  await writeFile(`dist/${slug || "index"}.html`, render(template, slug));
}
console.log(`Rendered ${pages.size} static pages.`);
