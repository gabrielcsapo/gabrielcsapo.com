import { tile } from "@utils/tiles";

export function archive(grid) {
  const blog = grid.closest(".blog");
  const cards = [...grid.children];
  const button = document.querySelector(".menu-topic .menu-button");
  const options = document.querySelectorAll(".menu-topic a");
  const empty = blog.querySelector(".wrap");
  let visible;

  function layout() {
    if (!visible.length) return;
    const width = document.documentElement.clientWidth;
    const ratios = visible.map(
      ({ img }) => Number(img.getAttribute("width")) / Number(img.getAttribute("height")),
    );
    const { columns, single, tiles } = tile(ratios, width);
    const side = width / columns;
    grid.style.setProperty("--columns", columns);
    grid.toggleAttribute("data-single", single);
    visible.forEach(({ card, img }, i) => {
      const { wide, tall } = tiles[i];
      card.style.setProperty("--wide", wide);
      card.style.gridColumn = `span ${wide}`;
      card.style.gridRow = `span ${tall}`;
      card.toggleAttribute("data-lead", tall > 1);
      const height = single
        ? Math.min(innerHeight * (width <= 700 ? 0.52 : 0.68), width <= 700 ? 420 : 720)
        : side * tall;
      const ratio = tall > 1 || single ? ratios[i] : Math.min(ratios[i], 1.5);
      img.sizes = `${Math.round(Math.max(side * wide, height * ratio))}px`;
    });
  }

  function filter(topic) {
    blog.dataset.topic = topic;
    button.setAttribute("aria-label", `Topic: ${topic || "all"}`);
    button.querySelector("span").textContent = topic || "All topics";
    for (const option of options) {
      if (option.dataset.topic === topic) option.setAttribute("aria-current", "page");
      else option.removeAttribute("aria-current");
    }
    visible = [];
    for (const card of cards) {
      card.hidden = Boolean(topic && card.dataset.topic !== topic);
      if (!card.hidden) visible.push({ card, img: card.querySelector("img") });
    }
    grid.hidden = !visible.length;
    empty.hidden = Boolean(visible.length);
    empty.querySelector("span").textContent = topic;
    layout();
  }

  filter(new URLSearchParams(location.search).get("topic") || "");
  new ResizeObserver(layout).observe(document.documentElement);
  window.addEventListener("resize", layout);
  for (const option of options) {
    option.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const { topic } = option.dataset;
      if (topic === blog.dataset.topic) return;
      history.replaceState(null, "", option.href);
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return filter(topic);
      }
      const root = document.documentElement;
      root.dataset.moving = "topic";
      document
        .startViewTransition(() => filter(topic))
        .finished.finally(() => delete root.dataset.moving);
    });
  }
}
