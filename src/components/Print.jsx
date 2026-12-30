import { Link, useLocation, useNavigate } from "react-router-dom";
import { loaders } from "virtual:posts";
import { canMove, move } from "@utils/moving";

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Everything a post needs, fetched as soon as someone shows interest in it.
const fetchPost = (slug) => Promise.all([import("../pages/posts/Post"), loaders[slug]()]);

// A photo in the sizes the build made of it. A post's title already says what its cover shows,
// so covers need no words of their own.
export function Photo({ photo, alt = "", sizes, loading = "lazy", fetchPriority }) {
  const webp = photo.sources?.webp;
  return (
    <span className="print-photo">
      <picture>
        {webp && <source srcSet={webp} sizes={sizes} type="image/webp" />}
        <img
          src={photo.img.src}
          width={photo.img.w}
          height={photo.img.h}
          alt={alt}
          loading={loading}
          decoding={loading === "eager" ? "sync" : "async"}
          fetchPriority={fetchPriority}
        />
      </picture>
    </span>
  );
}

// A post as a photographic print. Opening it grows the photo into the one at the top of the post.
export default function Print({ post, detail, className = "print", ...cover }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const to = `/${post.slug}`;
  // Lets the post's way back return to the same place in the list.
  const state = { fromList: pathname === "/posts" };
  const prefetch = () => void fetchPost(post.slug).catch(() => {});

  const open = async (event) => {
    const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey);
    if (!plain || event.altKey || !canMove()) return;
    event.preventDefault();
    const photo = event.currentTarget.querySelector(".print-photo");
    // On a slow connection, go without waiting for the whole post.
    const late = new Promise((resolve) => setTimeout(resolve, 500));
    await Promise.race([fetchPost(post.slug).catch(() => {}), late]);
    photo.style.viewTransitionName = "post-photo";
    move(
      "post",
      () => navigate(to, { state }),
      () => document.querySelector(`.post[data-slug="${post.slug}"]`),
    );
  };

  return (
    <Link
      className={className}
      to={to}
      state={state}
      onClick={open}
      onPointerEnter={prefetch}
      onFocus={prefetch}
    >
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
    </Link>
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
