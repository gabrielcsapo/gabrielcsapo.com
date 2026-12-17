import { Link } from "react-router-dom";
import { posts } from "virtual:posts";
import { useTitle } from "@utils/useTitle";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Most titles start with their subject, as in "Arduino - Weather Station". The list reads
// better with the subject set aside, next to the date.
function splitTitle(title) {
  const [, topic, name] = title.match(/^(\w+) - (.+)$/) ?? [];
  return topic ? { topic, name } : { name: title };
}

// Posts arrive newest first; keep that order and gather them under their year.
const years = [];
for (const post of posts) {
  const year = post.date.slice(0, 4);
  if (years.at(-1)?.year !== year) years.push({ year, posts: [] });
  years.at(-1).posts.push({ ...post, ...splitTitle(post.title) });
}

export default function Posts() {
  useTitle("Blog — Gabriel J. Csapo", "Things I wrote down while building hardware projects.");
  return (
    <section className="page wrap" aria-labelledby="posts-title">
      <p className="kicker">Blog</p>
      <h1 id="posts-title">
        Things I <em>wrote down.</em>
      </h1>
      {years.map(({ year, posts }) => (
        <section className="post-year" key={year} aria-label={year}>
          <h2>{year}</h2>
          <ul>
            {posts.map((post) => (
              <li key={post.slug}>
                <Link to={`/${post.slug}`}>
                  <span className="post-name">{post.name}</span>
                  {post.topic && <span className="post-topic">{post.topic}</span>}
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
