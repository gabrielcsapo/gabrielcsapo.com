import { Link, useSearchParams } from "react-router-dom";
import { posts } from "virtual:posts";
import { useTitle } from "@utils/useTitle";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Posts arrive newest first; keep that order and gather them under their year.
function byYear(list) {
  const years = [];
  for (const post of list) {
    const year = post.date.slice(0, 4);
    if (years.at(-1)?.year !== year) years.push({ year, posts: [] });
    years.at(-1).posts.push(post);
  }
  return years;
}

// Subjects, most written about first.
const topics = Object.entries(
  posts.reduce((counts, { topic }) => ({ ...counts, [topic]: (counts[topic] ?? 0) + 1 }), {}),
).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

export default function Posts() {
  useTitle("Blog — Gabriel J. Csapo", "Things I wrote down while building hardware projects.");
  // The chosen subject lives in the address (/posts?topic=Arduino), so it can be shared.
  const [params, setParams] = useSearchParams();
  const topic = params.get("topic") ?? "";
  const listed = posts.filter((post) => !topic || post.topic === topic);

  return (
    <section className="page wrap" aria-labelledby="posts-title">
      <p className="kicker">Blog</p>
      <h1 id="posts-title">
        Things I <em>wrote down.</em>
      </h1>
      <p className="lede">
        {posts.length} notes from hardware projects, and a few thoughts along the way.
      </p>

      <div className="topics" role="group" aria-label="Show posts about">
        {[["", posts.length], ...topics].map(([name, count]) => (
          <button
            key={name || "all"}
            type="button"
            aria-pressed={topic === name}
            onClick={() => setParams(name ? { topic: name } : {}, { replace: true })}
          >
            {name || "All"}
            <span className="topic-count">{count}</span>
          </button>
        ))}
      </div>

      {byYear(listed).map(({ year, posts }) => (
        <section className="post-year" key={year} aria-label={year}>
          <h2>{year}</h2>
          <ul>
            {posts.map((post) => (
              <li key={post.slug}>
                <Link to={`/${post.slug}`}>
                  <span className="post-name">{post.name}</span>
                  <span className="post-topic">{post.topic}</span>
                  <time dateTime={post.date}>{day.format(new Date(post.date))}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
