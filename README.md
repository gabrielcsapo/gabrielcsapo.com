# gabrielcsapo.com

Gabriel J. Csapo's platform engineering portfolio. React and MDX render the HTML at
build time. Vite bundles the browser scripts separately, so readers can open posts
without loading React or enabling JavaScript.

- `pnpm dev` starts the local site.
- `pnpm build` creates the static deployment in `dist/`.
- `pnpm preview` serves the last production build locally.
- `pnpm lint` checks source files.

The homepage shows the four newest posts. The archive at `/posts` links to each
article at `/<slug>`. Career history is at `/resume`, and downloads are in `public/files/`.

`scripts/build.js` compiles the client and a temporary Node renderer in `dist-ssr/`.
`src/render.jsx` writes a complete HTML document for each route, including a custom
404 page. Only `dist/` is published. The dev server uses the same renderer on request.

Search opens from the header on every page (⌘K, Ctrl K or `/`). Opening it loads
five recent previews. The first query loads MiniSearch and an index generated
by the posts plugin during the build. The index stores word frequencies and
short result summaries. Article bodies stay in their own HTML files.

Prism highlights code during the build. For a new language, check the imports in
`src/components/CodeBlock.tsx` and add its grammar and any prerequisites there.
Examples without a matching grammar still display as plain text and support Copy.

The blog is a grid of every post's cover, edge to edge, newest first. `src/utils/tiles.js` picks
the number of columns and which posts take two places, so that no row is left short. The menu in
the header narrows it to one topic, kept in the address (`/posts?topic=Arduino`).

Each post's `image` in its front matter is its cover photo on the homepage and the blog; a post
without one borrows a photo from `src/assets/covers/` (add more there for variety; sources and
licenses are in `src/assets/CREDITS.md`). The colors and the typeface (Schibsted Grotesk,
self-hosted) are set at the top of `src/app.css`.

A post opens as a spread that fills the window: its cover stays on the left and its words are on
the right. Once you scroll, the header holds the title. Floating on the left are the way back, a line for
each section, which open to their names, and the Aa button, which changes the
typeface, size and paper, and the browser remembers the choice in `src/client/reading.js`.
The paper colors are in `src/app.css`.

The resume download is `public/gabriel-csapo-resume.pdf`.
Pushing to `main` triggers the existing GitHub Pages deployment workflow.
