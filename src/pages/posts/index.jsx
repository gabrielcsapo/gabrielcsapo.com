import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { posts } from "virtual:posts";
import PostGrid from "@components/PostGrid";
import { useTitle } from "@utils/useTitle";

// The header's topic menu says which posts are shown.
export default function Posts() {
  useTitle(
    "Blog — Gabriel J. Csapo",
    "Notes on engineering, hardware projects, and building in the open.",
  );
  const [params] = useSearchParams();
  const topic = params.get("topic") ?? "";
  const shown = useMemo(() => posts.filter((post) => !topic || post.topic === topic), [topic]);

  return (
    <section className="blog" data-topic={topic} aria-labelledby="posts-title">
      <h1 id="posts-title" className="visually-hidden">
        Blog
      </h1>
      {shown.length ? (
        <PostGrid posts={shown} />
      ) : (
        <div className="wrap">
          <p className="lede">Nothing here about “{topic}” yet. Pick another topic above.</p>
        </div>
      )}
    </section>
  );
}
