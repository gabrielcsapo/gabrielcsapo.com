import { posts } from "virtual:posts";
import Print from "@components/Print";

export default function Posts() {
  return (
    <section className="blog" aria-labelledby="posts-title">
      <h1 id="posts-title" className="visually-hidden">
        Blog
      </h1>
      <ul className="post-grid">
        {posts.map((post, i) => (
          <li
            key={post.slug}
            data-topic={post.topic}
            style={{ "--card": `card-${post.slug}`, "--i": i }}
          >
            <Print
              className="tile"
              post={post}
              detail
              sizes="(max-width: 700px) 50vw, 320px"
              fetchPriority={i === 0 ? "high" : undefined}
            />
          </li>
        ))}
      </ul>
      <div className="wrap" hidden>
        <p className="lede">
          Nothing here about “<span />” yet. Pick another topic above.
        </p>
      </div>
    </section>
  );
}
