# gabrielcsapo.com

Gabriel J. Csapo's platform engineering portfolio. Built with React and Vite.

- `pnpm dev` starts the local site.
- `pnpm build` creates the static deployment in `dist/`.
- `pnpm lint` checks source files.

The public site is the homepage. The writing in `posts/` is published at `/posts`
(one page per post at the top level, `/<slug>`), which the Blog link in the header opens.
The build writes an HTML file for each of those pages so GitHub Pages finds them; without one it
answers with a 404 status, which search engines skip. Downloads the posts refer to are in
`public/files/`. Blog search, tags, and RSS are disabled; their old components are kept as source
material only.

The resume download is `public/gabriel-csapo-resume.pdf`.
Pushing to `main` triggers the existing GitHub Pages deployment workflow.
