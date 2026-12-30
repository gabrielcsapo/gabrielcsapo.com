import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { loaders, posts } from "virtual:posts";
import CodeBlock from "@components/CodeBlock";
import InterfaceIcon from "@components/InterfaceIcon";
import { useTitle } from "@utils/useTitle";
import NotFound from "../*.jsx";

const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

const bodies = {};
const bodyFor = (slug) => (bodies[slug] ??= lazy(loaders[slug]));

function slugifyHeading(node) {
  const text = (function collect(item) {
    if (typeof item === "string" || typeof item === "number") return String(item);
    if (Array.isArray(item)) return item.map(collect).join("");
    if (item && typeof item === "object" && "props" in item) return collect(item.props.children);
    return "";
  })(node);
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function resolvePostHref(href = "") {
  const files = href.indexOf("/files/");
  if (files > -1 && !/^[a-z]+:/i.test(href)) {
    return { internal: false, to: href.slice(files) };
  }
  const relativePost = href.match(/^\.\.\/\d{4}-\d{2}-\d{2}-([^/#?]+)\/[^#?]+\.mdx?(#.*)?$/);
  if (relativePost) {
    const [, folderSlug, hash = ""] = relativePost;
    const match = posts.find((item) => item.slug === folderSlug);
    if (match) return { internal: true, to: `/${match.slug}${hash}` };
  }
  if (href.startsWith("/") && !href.startsWith("//")) {
    return { internal: true, to: href };
  }
  return { internal: false, to: href };
}

// Downloads live in /files; internal post slugs route client-side via Link.
function PostLink({ href = "", children }) {
  const resolved = resolvePostHref(href);
  if (resolved.internal) return <Link to={resolved.to}>{children}</Link>;
  return <a href={resolved.to}>{children}</a>;
}

function PostHeading(Tag) {
  return function Heading({ children, ...props }) {
    const base = slugifyHeading(children);
    const id = props.id || base;
    return (
      <Tag {...props} id={id || undefined} data-heading-base={props.id ? undefined : base || undefined}>
        {id ? (
          <a className="heading-permalink" href={`#${id}`}>
            {children}
          </a>
        ) : (
          children
        )}
      </Tag>
    );
  };
}

// Photos inside a post arrive as a set of sizes; anything else is a plain address.
function PostImage({ src, alt = "" }) {
  // Captions were written as markdown; keep the words and drop the link syntax.
  const caption = alt
    .replace('"fullWidth"', "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`/g, "")
    .trim();
  if (src && typeof src === "object" && src.kind === "excalidraw") {
    return (
      <figure className="excalidraw-figure" role="img" aria-label={caption || undefined}>
        <div dangerouslySetInnerHTML={{ __html: src.svg }} />
      </figure>
    );
  }
  const sized = typeof src === "object";
  return (
    <figure>
      {sized ? (
        <picture>
          <source
            srcSet={src.sources.webp}
            sizes="(max-width: 760px) 100vw, 720px"
            type="image/webp"
          />
          <img
            src={src.img.src}
            width={src.img.w}
            height={src.img.h}
            alt={caption}
            loading="lazy"
          />
        </picture>
      ) : (
        <img src={src} alt={caption} loading="lazy" />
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

const MDX_COMPONENTS = {
  a: PostLink,
  h2: PostHeading("h2"),
  h3: PostHeading("h3"),
  h4: PostHeading("h4"),
  img: PostImage,
  pre: Fence,
  table: (props) => (
    <div className="table-scroll">
      <table {...props} />
    </div>
  ),
};

function scrollToHeading(event, id, afterScroll) {
  const el = document.getElementById(id);
  if (!el) return;
  event.preventDefault();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  window.history.replaceState(null, "", `#${id}`);
  if (afterScroll) afterScroll(event);
}

function useActiveHeading(headings, railRef) {
  const [activeId, setActiveId] = useState(() => headings[0]?.id || "");

  useEffect(() => {
    if (!headings.length) return;
    setActiveId(headings[0].id);
    railRef.current?.style.setProperty("--active-progress", "0.22");
    let frame = 0;

    const update = () => {
      frame = 0;
      const offset = 140;
      const resolved = [];
      for (const item of headings) {
        const el = document.getElementById(item.id);
        if (el) resolved.push({ id: item.id, el });
      }
      if (!resolved.length) return;

      let activeIdx = 0;
      for (let i = 0; i < resolved.length; i++) {
        if (resolved[i].el.getBoundingClientRect().top <= offset) {
          activeIdx = i;
        } else {
          break;
        }
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nearBottom = window.scrollY >= maxScroll - 28;
      if (nearBottom) activeIdx = resolved.length - 1;

      let progress = 1;
      if (!nearBottom) {
        const startY =
          activeIdx === 0
            ? 0
            : resolved[activeIdx].el.getBoundingClientRect().top + window.scrollY - offset;
        const nextEl = resolved[activeIdx + 1]?.el;
        const proseEl = document.querySelector(".prose");
        const fallbackEnd = proseEl
          ? proseEl.getBoundingClientRect().bottom + window.scrollY - window.innerHeight * 0.55
          : maxScroll;
        const endY = nextEl
          ? nextEl.getBoundingClientRect().top + window.scrollY - offset
          : Math.max(startY + 200, fallbackEnd);
        const ratio = Math.min(1, Math.max(0, (window.scrollY - startY) / Math.max(1, endY - startY)));
        progress = 0.2 + 0.8 * ratio;
      }

      railRef.current?.style.setProperty("--active-progress", progress.toFixed(3));
      const nextId = resolved[activeIdx].id;
      setActiveId((prev) => (prev === nextId ? prev : nextId));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    const timer = window.setTimeout(update, 180);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [headings, railRef]);

  return activeId;
}

function TocLinks({ headings, activeId, onSelect }) {
  return (
    <ol className="post-toc-list">
      {headings.map((item) => {
        const isActive = item.id === activeId;
        const cls = [
          item.depth === 3 ? "is-sub" : "",
          isActive ? "is-active" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <li key={item.id} className={cls || undefined}>
            <a
              href={`#${item.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={(event) => scrollToHeading(event, item.id, onSelect)}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

function seriesOf(post) {
  if (!post.series) return [];
  return posts.filter((item) => item.series === post.series).sort((a, b) => a.order - b.order);
}

function SeriesWayfinder({ post, series, place }) {
  return (
    <nav className="series-wayfinder" aria-label={`${post.series} series`}>
      <div className="series-wayfinder-label">
        <span className="series-wayfinder-name">{post.series}</span>
        <span className="series-wayfinder-count">
          Part {place + 1} of {series.length}
        </span>
      </div>
      <ol className="series-stops">
        {series.map((item, index) => {
          const state = index === place ? "current" : index < place ? "visited" : "upcoming";
          return (
            <li key={item.slug} className={`series-stop is-${state}`}>
              <Link
                to={`/${item.slug}`}
                aria-current={index === place ? "page" : undefined}
                aria-label={`Part ${index + 1}: ${item.title}`}
                title={`${String(index + 1).padStart(2, "0")} — ${item.title}`}
              >
                <span className="series-stop-dot" />
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function labelOf(item) {
  return item.name && item.name !== item.title ? `${item.name}: ${item.title}` : item.title;
}

function NextArticle({ post, series, place }) {
  if (series.length < 2) return null;
  const next = series[place + 1];
  const destination = next ?? series[0];
  if (!destination || destination.slug === post.slug) return null;
  const summary =
    next?.description || next?.excerpt || destination.description || destination.excerpt;
  return (
    <nav className="series-continuation" aria-label={`More in ${post.series}`}>
      <Link className="next-article" to={`/${destination.slug}`}>
        <span className="next-kicker">
          <span>{next ? `Next in ${post.series}` : `End of ${post.series}`}</span>
          <span>
            {String(next ? place + 2 : 1).padStart(2, "0")} /{" "}
            {String(series.length).padStart(2, "0")}
          </span>
        </span>
        <span className="next-heading">
          <span className="next-title">
            {next ? labelOf(destination) : `Start from 01: ${labelOf(destination)}`}
          </span>
          <InterfaceIcon name="arrow-right" size={22} />
        </span>
        {summary && <span className="next-excerpt">{summary}</span>}
      </Link>
      <ol className="series-strip">
        {series.map((item, index) => {
          const isCurrent = index === place;
          return (
            <li key={item.slug} className={isCurrent ? "is-current" : undefined}>
              <Link to={`/${item.slug}`} aria-current={isCurrent ? "page" : undefined}>
                <span className="series-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="series-strip-title">{labelOf(item)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function relatedTo(post) {
  if (!post.related?.length) return [];
  return post.related
    .map((slug) => posts.find((candidate) => candidate.slug === slug))
    .filter(Boolean);
}

function RelatedArticles({ post, hasSeriesContinuation }) {
  const items = relatedTo(post);
  if (!items.length) return null;
  return (
    <nav
      className={hasSeriesContinuation ? "related-articles after-series" : "related-articles"}
      aria-label="Related posts"
    >
      <p className="related-kicker">Related</p>
      <ul className="related-list">
        {items.map((item) => {
          const seriesCount = item.series ? seriesOf(item).length : 0;
          return (
            <li key={item.slug}>
              <Link className="related-item" to={`/${item.slug}`}>
                <span className="related-heading">
                  <span className="related-title-group">
                    <span className="related-title">{labelOf(item)}</span>
                    {seriesCount > 1 && <span className="series-badge">{seriesCount} parts</span>}
                  </span>
                  <span className="related-meta">
                    <span>{item.minutes} min read</span>
                    <InterfaceIcon name="arrow-right" size={16} />
                  </span>
                </span>
                {item.description && (
                  <span className="related-description">{item.description}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PostTocRail({ headings, activeId, railRef }) {
  const activeIndex = Math.max(
    0,
    headings.findIndex((item) => item.id === activeId),
  );
  return (
    <nav ref={railRef} className="post-toc-rail" aria-label="On this page">
      <ol className="post-toc-rail-list">
        {headings.map((item, index) => {
          const state =
            index === activeIndex
              ? "is-active"
              : index < activeIndex
                ? "is-visited"
                : "is-upcoming";
          const depthCls = item.depth === 3 ? "is-sub" : "";
          return (
            <li
              key={item.id}
              className={`post-toc-item ${state} ${depthCls}`.trim()}
              style={{ "--toc-index": index }}
            >
              <a
                href={`#${item.id}`}
                aria-current={index === activeIndex ? "location" : undefined}
                onClick={(event) => scrollToHeading(event, item.id)}
              >
                <span className="post-toc-tick" aria-hidden="true">
                  <span className="post-toc-tick-fill" />
                </span>
                <span className="post-toc-label">{item.text}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function PostToc({ headings }) {
  const railRef = useRef(null);
  const activeId = useActiveHeading(headings, railRef);
  return (
    <>
      <PostTocRail headings={headings} activeId={activeId} railRef={railRef} />
      <details className="post-toc-inline">
        <summary>On this page</summary>
        <TocLinks
          headings={headings}
          activeId={activeId}
          onSelect={(event) => {
            const details = event.currentTarget.closest("details");
            if (details) details.open = false;
          }}
        />
      </details>
    </>
  );
}

function PostPage({ post }) {
  const { hash } = useLocation();
  const heading =
    post.name && post.name !== post.title ? `${post.name}: ${post.title}` : post.title;
  useTitle(`${heading} — Gabriel J. Csapo`, post.description || post.excerpt);
  const Body = bodyFor(post.slug);
  const series = seriesOf(post);
  const place = series.findIndex((item) => item.slug === post.slug);
  const [domHeadings, setDomHeadings] = useState([]);
  const headings = useMemo(
    () => (post.headings?.length ? post.headings : domHeadings),
    [post.headings, domHeadings],
  );
  const hasToc = useMemo(
    () => headings.filter((item) => item.depth === 2).length >= 2,
    [headings],
  );

  useEffect(() => {
    setDomHeadings([]);
    const syncHeadings = () => {
      const counts = new Map();
      const collected = [];
      for (const el of document.querySelectorAll(".prose [data-heading-base]")) {
        const base = el.getAttribute("data-heading-base");
        if (!base) continue;
        const seen = counts.get(base) || 0;
        counts.set(base, seen + 1);
        const nextId = seen === 0 ? base : `${base}-${seen + 1}`;
        if (el.id !== nextId) {
          el.id = nextId;
          const anchor = el.querySelector("a.heading-permalink");
          if (anchor) anchor.setAttribute("href", `#${nextId}`);
        }
        const tag = el.tagName.toLowerCase();
        if (tag === "h2" || tag === "h3") {
          collected.push({
            depth: tag === "h2" ? 2 : 3,
            text: (el.textContent || "").replace(/\s*#$/, "").trim(),
            id: el.id,
          });
        }
      }
      if (!post.headings?.length && collected.length) {
        setDomHeadings(collected);
      }
    };
    syncHeadings();
    const timer = setTimeout(syncHeadings, 150);
    return () => clearTimeout(timer);
  }, [post.slug, post.headings]);

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    let cancelled = false;
    const tryScroll = (attempt = 0) => {
      if (cancelled) return;
      const el = document.getElementById(id);
      if (el) el.scrollIntoView();
      else if (attempt < 15) setTimeout(() => tryScroll(attempt + 1), 40);
    };
    tryScroll();
    return () => {
      cancelled = true;
    };
  }, [post.slug, hash]);
  return (
    <article className="page post wrap">
      <Link className="kicker" to="/posts">
        ← Posts
      </Link>
      {series.length > 1 ? (
        <SeriesWayfinder post={post} series={series} place={place} />
      ) : (
        post.name && post.name !== post.title && <p className="series-place">{post.name}</p>
      )}
      <h1>{post.title}</h1>
      <p className="post-meta">
        <time dateTime={post.date}>{fullDate.format(new Date(post.date))}</time> · {post.minutes}{" "}
        min read
      </p>
      {hasToc && <PostToc headings={headings} />}
      <div className="prose">
        <Suspense>
          <Body components={MDX_COMPONENTS} />
        </Suspense>
      </div>
      <NextArticle post={post} series={series} place={place} />
      <RelatedArticles post={post} hasSeriesContinuation={series.length > 1} />
    </article>
  );
}

export default function Post() {
  const { slug } = useParams();
  const post = posts.find((candidate) => candidate.slug === slug);
  return post ? <PostPage key={slug} post={post} /> : <NotFound />;
}
