import { useEffect, useMemo, useState } from "react";
import { useNavigationType } from "react-router-dom";
import Print from "@components/Print";
import { tile } from "@utils/tiles";

const page = document.documentElement;

function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    width: page.clientWidth,
    height: window.innerHeight,
  }));
  useEffect(() => {
    const update = () =>
      setViewport((prev) =>
        prev.width === page.clientWidth && prev.height === window.innerHeight
          ? prev
          : { width: page.clientWidth, height: window.innerHeight },
      );
    const watcher = new ResizeObserver(update);
    watcher.observe(page);
    window.addEventListener("resize", update, { passive: true });
    return () => {
      watcher.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return viewport;
}

// Posts as photos side by side across the whole page, with nothing between them.
export default function PostGrid({ posts }) {
  const { width, height } = useViewport();
  const ratios = useMemo(() => posts.map(({ cover: { img } }) => img.w / img.h), [posts]);
  const { columns, single, tiles } = useMemo(() => tile(ratios, width), [ratios, width]);
  const side = width / columns;
  const navHeight = width <= 700 ? 70 : 88;
  const visibleGridHeight = Math.max(side, height - navHeight);

  // The photos fade in on arrival, but not on the way back from a post.
  const returning = useNavigationType() === "POP";
  const [arriving, setArriving] = useState(!returning);
  useEffect(() => {
    const timer = setTimeout(() => setArriving(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ul
      className="post-grid"
      data-arriving={arriving || undefined}
      data-single={single || undefined}
      style={{ "--columns": columns }}
    >
      {posts.map((post, index) => {
        const { wide, tall, row = 0 } = tiles[index];
        const tileHeight = single
          ? Math.min(height * (width <= 700 ? 0.52 : 0.68), width <= 700 ? 420 : 720)
          : side * tall;
        // Caps ultra-wide schematic diagrams inside small 1×1 square tiles so they don't pull hero sizes.
        const coverRatio = tall > 1 || single ? ratios[index] : Math.min(ratios[index], 1.5);
        const needed = Math.max(side * wide, tileHeight * coverRatio);
        const eager = single || row * side < visibleGridHeight;
        return (
          <li
            key={post.slug}
            data-lead={tall > 1 || undefined}
            style={{
              "--card": `card-${post.slug}`,
              "--i": index,
              "--wide": wide,
              gridColumn: `span ${wide}`,
              gridRow: `span ${tall}`,
            }}
          >
            <Print
              className="tile"
              post={post}
              detail
              sizes={`${Math.round(needed)}px`}
              loading={eager ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
            />
          </li>
        );
      })}
    </ul>
  );
}
