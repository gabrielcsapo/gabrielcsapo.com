import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loaders, posts } from "virtual:posts";
import Contents, { FindSections } from "@components/Contents";
import { Photo, PrintTable } from "@components/Print";
import ReadingTools from "@components/ReadingTools";
import { useOverPhoto } from "@utils/useOverPhoto";
import { useTitle } from "@utils/useTitle";
import "@fontsource-variable/literata";
import NotFound from "../*.jsx";

const CodeBlock = lazy(() => import("@components/CodeBlock"));

const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

const bodies = {};
const bodyFor = (slug) => (bodies[slug] ??= lazy(loaders[slug]));

// Downloads live in /files, however the post happened to point at them.
function PostLink({ href = "", children }) {
  const files = href.indexOf("/files/");
  const isDownload = files > -1 && !/^[a-z]+:/i.test(href);
  return <a href={isDownload ? href.slice(files) : href}>{children}</a>;
}

// Streams silent looping clips only once the reader scrolls near them, reserving exact dimensions up front.
function LazyVideo({ src, width, height, label }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.defaultMuted = true;
    el.muted = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setActive(true);
        observer.disconnect();
      },
      { rootMargin: "320px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={active ? src : undefined}
      width={width}
      height={height}
      style={{ aspectRatio: `${width} / ${height}` }}
      aria-label={label || undefined}
      autoPlay
      loop
      muted
      playsInline
      preload="none"
    />
  );
}

// Photos inside a post arrive as a set of sizes, clips as a video descriptor, anything else as an address.
function PostImage({ src, alt = "" }) {
  // Captions were written as markdown; keep the words and drop the link syntax.
  const caption = alt
    .replace('"fullWidth"', "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`/g, "")
    .trim();
  const isVideo = typeof src === "object" && Boolean(src?.video);
  const sized = typeof src === "object" && !isVideo;
  const webp = sized ? src.sources?.webp : null;
  const figureSizes = sized
    ? `(max-width: 900px) min(${src.img.w}px, calc(100vw - 5rem)), min(${src.img.w}px, calc(57vw - clamp(96px, 10.8vw, 240px)))`
    : undefined;
  return (
    <figure>
      {isVideo ? (
        <LazyVideo src={src.video} width={src.w} height={src.h} label={caption} />
      ) : sized ? (
        <picture>
          {webp && <source srcSet={webp} sizes={figureSizes} type="image/webp" />}
          <img
            src={src.img.src}
            width={src.img.w}
            height={src.img.h}
            alt={caption}
            loading="lazy"
            decoding="async"
          />
        </picture>
      ) : (
        <img src={src} alt={caption} loading="lazy" decoding="async" />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function Fence({ children }) {
  const { className, children: code } = children?.props ?? {};
  if (!className) return <pre className="code-plain">{children}</pre>;
  return <CodeBlock language={className} code={code} />;
}

const components = {
  a: PostLink,
  img: PostImage,
  pre: Fence,
  table: (props) => (
    <div className="table-scroll">
      <table {...props} />
    </div>
  ),
};

// What to read after a post: its own subject first, and the closest in time.
function readNext(post) {
  const place = posts.indexOf(post);
  const distance = (other) => Math.abs(posts.indexOf(other) - place);
  return posts
    .filter((other) => other !== post)
    .sort(
      (a, b) => (b.topic === post.topic) - (a.topic === post.topic) || distance(a) - distance(b),
    )
    .slice(0, 3);
}

// Matches the cover's rendered width under `object-fit: cover` inside the 43vw × 100svh split
// on wide screens and the 100vw × min(72svh, 720px) banner on narrower ones.
function coverSizes(cover) {
  const ratio = cover.img.w / cover.img.h;
  const mobileHeightWidth = `${Math.round(72 * ratio)}vh`;
  const mobileCapWidth = `${Math.round(720 * ratio)}px`;
  const desktopHeightWidth = `${Math.round(100 * ratio)}vh`;
  return `(max-width: 900px) max(100vw, min(${mobileHeightWidth}, ${mobileCapWidth})), max(43vw, ${desktopHeightWidth})`;
}

function PostPage({ post }) {
  useTitle(`${post.title} — Gabriel J. Csapo`, post.excerpt);
  const Body = bodyFor(post.slug);
  const [sections, setSections] = useState([]);
  const overPhoto = useOverPhoto();

  return (
    <>
      {/* An open book: the cover on one side stays while the words on the other go by. */}
      <article className="post" data-slug={post.slug}>
        <header className="post-cover">
          <Photo
            photo={post.cover}
            sizes={coverSizes(post.cover)}
            loading="eager"
            fetchPriority="high"
          />
          <div className="post-title">
            <h1>{post.name}</h1>
            <p className="post-meta">
              <span>{post.topic}</span>
              <time dateTime={post.date}>{fullDate.format(new Date(post.date))}</time>
              <span>{post.minutes} min read</span>
            </p>
          </div>
        </header>
        <div className="reading-rail" data-over-photo={overPhoto || undefined}>
          <Contents sections={sections} />
          <ReadingTools />
        </div>
        <div className="post-page">
          <div className="prose">
            <Suspense>
              <Body components={components} />
              <FindSections onFound={setSections} />
            </Suspense>
          </div>
        </div>
      </article>
      <aside className="read-next wrap" aria-labelledby="read-next-title">
        <div className="section-head">
          <h2 id="read-next-title" className="section-title">
            Read next
          </h2>
          <Link className="text-link" to="/posts">
            All {posts.length} posts
          </Link>
        </div>
        <PrintTable posts={readNext(post)} />
      </aside>
    </>
  );
}

export default function Post() {
  const { slug } = useParams();
  const post = posts.find((candidate) => candidate.slug === slug);
  return post ? <PostPage key={slug} post={post} /> : <NotFound />;
}
