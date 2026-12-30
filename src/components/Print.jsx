const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Deferred covers reserve their space in CSS. The noscript image keeps every
// print visible when the browser runs without JavaScript.
export function Photo({ photo, alt = "", sizes, loading = "lazy", fetchPriority }) {
  const { src, w, h } = photo.img;
  const webp = photo.sources?.webp;
  const deferred = loading === "lazy" && !alt;
  return (
    <span className="print-photo">
      {deferred ? (
        <>
          <img
            data-src={src}
            data-srcset={webp}
            sizes={sizes}
            width={w}
            height={h}
            alt=""
            decoding="async"
            fetchPriority={fetchPriority}
          />
          <noscript>
            <img src={src} srcSet={webp} sizes={sizes} alt="" loading="lazy" />
          </noscript>
        </>
      ) : (
        <picture>
          {webp && <source srcSet={webp} sizes={sizes} type="image/webp" />}
          <img
            src={src}
            width={w}
            height={h}
            alt={alt}
            loading={loading}
            decoding={loading === "eager" ? "sync" : "async"}
            fetchPriority={fetchPriority}
          />
        </picture>
      )}
    </span>
  );
}

export default function Print({ post, detail, className = "print", ...cover }) {
  return (
    <a className={className} href={`/${post.slug}`} data-post={post.slug}>
      <Photo photo={post.cover} {...cover} />
      <span className="print-caption">
        <span className="print-name">{post.name}</span>
        {detail && (
          <span className="print-detail">
            <span className="print-topic">{post.topic}, </span>
            <time dateTime={post.date}>{date.format(new Date(post.date))}</time>
          </span>
        )}
      </span>
    </a>
  );
}

// Prints laid out in rows, each put down a little differently.
export function PrintTable({ posts }) {
  return (
    <ul className="prints">
      {posts.map((post) => (
        <li key={post.slug}>
          <Print
            post={post}
            detail
            sizes="(max-width: 700px) calc((100vw - 84px) / 2), min(364px, calc((100vw - 204px) / 3))"
          />
        </li>
      ))}
    </ul>
  );
}
