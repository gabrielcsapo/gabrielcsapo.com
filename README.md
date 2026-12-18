# gabrielcsapo.com

Gabriel J. Csapo's platform engineering portfolio. Built with React and Vite.

- `pnpm dev` starts the local site.
- `pnpm build` creates the static deployment in `dist/`.
- `pnpm lint` checks source files.

The public site is the homepage. The writing in `posts/` is published at `/posts`
(one page per post at the top level, `/<slug>`), which the Blog link in the header opens.
The build writes an HTML file for each of those pages so GitHub Pages finds them; without one it
answers with a 404 status, which search engines skip. Downloads the posts refer to are in
`public/files/`.

Search opens in a dialog from the header on every page (⌘K, Ctrl K or `/`) and covers every
post with no server: at build time the posts plugin writes the plain text of each post into its
own file, which loads, with the dialog, the first time someone opens search. The blog page can be
narrowed to one subject, kept in the address (`/posts?topic=Arduino`). Tags and RSS are disabled; their old components are kept as source material only.

The resume download is `public/gabriel-csapo-resume.pdf`.
Pushing to `main` triggers the existing GitHub Pages deployment workflow.
