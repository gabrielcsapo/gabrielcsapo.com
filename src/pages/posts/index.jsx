import { Link } from "react-router-dom";
import { posts } from "virtual:posts";
import { useTitle } from "@utils/useTitle";

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Posts arrive newest first. A series is shown once, in reading order, under the year of its newest part.
const years = [];
const seen = new Set();
for (const post of posts) {
  const year = post.date.slice(0, 4);
  if (years.at(-1)?.year !== year) years.push({ year, items: [] });
  const bucket = years.at(-1).items;
  if (!post.series) {
    bucket.push({ type: "post", post });
    continue;
  }
  if (seen.has(post.series)) continue;
  seen.add(post.series);
  const members = posts.filter((item) => item.series === post.series);
  const meta = members.find((item) => item.seriesTitle || item.seriesDescription);
  bucket.push({
    type: "series",
    name: post.series,
    date: post.date,
    title: meta?.seriesTitle || "",
    description: meta?.seriesDescription || "",
    posts: members.sort((a, b) => a.order - b.order),
  });
}

export default function Posts() {
  useTitle("Posts — Gabriel J. Csapo", "Things I wrote down while building hardware projects.");
  return (
    <section className="page wrap" aria-labelledby="posts-title">
      <p className="kicker">Posts</p>
      <h1 id="posts-title">
        Things I <em>wrote down.</em>
      </h1>
      {years.map(({ year, items }) => (
        <section className="post-year" key={year} aria-label={year}>
          <h2>{year}</h2>
          <ul>
            {items.map((item) =>
              item.type === "post" ? (
                <li key={item.post.slug}>
                  <Link to={`/${item.post.slug}`}>{item.post.name || item.post.title}</Link>
                  <time dateTime={item.post.date}>{day.format(new Date(item.post.date))}</time>
                  {item.post.name && item.post.title && item.post.title !== item.post.name && (
                    <Link className="post-title" to={`/${item.post.slug}`}>
                      {item.post.title}
                    </Link>
                  )}
                  {item.post.description && (
                    <p className="post-description">{item.post.description}</p>
                  )}
                </li>
              ) : (
                <li className="series" key={item.name}>
                  <div className="series-header">
                    <div className="series-heading">
                      <span className="series-name">{item.name}</span>
                      <span className="series-badge">{item.posts.length} parts</span>
                    </div>
                    <time dateTime={item.date}>{day.format(new Date(item.date))}</time>
                  </div>
                  {item.title && <p className="series-title">{item.title}</p>}
                  {item.description && <p className="series-description">{item.description}</p>}
                  <ol className="series-parts">
                    {item.posts.map((post, index) => (
                      <li key={post.slug}>
                        <Link to={`/${post.slug}`}>
                          <span className="series-index">{String(index + 1).padStart(2, "0")}</span>
                          {post.name || post.title}
                        </Link>
                        {post.name && post.title && post.title !== post.name && (
                          <p className="post-title">{post.title}</p>
                        )}
                        {post.description && <p className="post-description">{post.description}</p>}
                      </li>
                    ))}
                  </ol>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
    </section>
  );
}
