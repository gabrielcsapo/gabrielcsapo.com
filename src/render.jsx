import { renderToStaticMarkup } from "react-dom/server";
import { posts } from "virtual:posts";
import Layout from "./Layout";
import Home from "./pages/index";
import Blog from "./pages/posts/index";
import Post from "./pages/posts/Post";
import Resume from "./pages/resume";
import Lost from "./pages/*.jsx";

export const pages = new Map([
  [
    "",
    {
      title: "Gabriel J. Csapo — Platform Engineer",
      description:
        "Gabe Csapo builds frontend platforms, frameworks, and developer tools—currently at Vanta, previously at LinkedIn, PayPal, and eBay.",
      Page: Home,
    },
  ],
  [
    "posts",
    {
      title: "Blog — Gabriel J. Csapo",
      description: "Notes on engineering, hardware projects, and building in the open.",
      Page: Blog,
    },
  ],
  [
    "resume",
    {
      title: "Résumé — Gabriel J. Csapo",
      description:
        "A decade building frontend platforms, frameworks, and developer tools at Vanta, LinkedIn, PayPal, and eBay.",
      Page: Resume,
    },
  ],
  [
    "404",
    {
      title: "Page not found — Gabriel J. Csapo",
      description: "There’s no page at this address.",
      Page: Lost,
    },
  ],
]);

for (const post of posts) {
  if (!/^[\w-]+$/.test(post.slug) || pages.has(post.slug) || post.slug === "index") {
    throw new Error(`Invalid or duplicate post slug: ${post.slug}`);
  }
  pages.set(post.slug, {
    title: `${post.title} — Gabriel J. Csapo`,
    description: post.excerpt,
    Page: Post,
    post,
  });
}

export function render(template, slug) {
  const { title, description, Page, post } = pages.get(slug) ?? pages.get("404");
  const head = renderToStaticMarkup(
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
    </>,
  );
  const body = renderToStaticMarkup(
    <Layout slug={slug} post={post}>
      <Page post={post} />
    </Layout>,
  );
  if (post)
    template = template.replace(
      '<html lang="en"',
      '<html lang="en" data-font="serif" data-size="medium" data-paper="white"',
    );
  return template.replace("<!--page-head-->", () => head).replace("<!--page-body-->", () => body);
}
