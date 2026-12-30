# gabrielcsapo.com

Gabriel J. Csapo's platform engineering portfolio. Built with React and Vite.

- `pnpm dev` starts the local site.
- `pnpm build` creates the static deployment in `dist/`.
- `pnpm lint` checks source files.

The public site is the homepage, a short note above a few prints: the four newest
posts and the way to the rest. The full
writing archive in `posts/` is published at `/posts` (one page per post at the top level,
`/<slug>`), and the career history and PDF download live at `/resume`—both linked
in the header’s menu. The build writes an HTML file for each of those pages so GitHub Pages finds them;
without one it answers with a 404 status, which search engines skip. Downloads the posts refer
to are in `public/files/`.

Search opens in a dialog from the header on every page (⌘K, Ctrl K or `/`) and covers every
post with no server: at build time the posts plugin writes the plain text of each post into its
own file, which loads, with the dialog, the first time someone opens search.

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
typeface, size and paper, and the browser remembers the choice (`src/utils/useReading.js`; the
papers' colors are in `src/app.css`).

The resume download is `public/gabriel-csapo-resume.pdf`.
Pushing to `main` triggers the existing GitHub Pages deployment workflow.
