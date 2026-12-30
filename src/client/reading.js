import copy from "copy-text-to-clipboard";

const sizes = ["small", "medium", "large", "larger"];

export function reading(setTheme) {
  const root = document.documentElement;
  const tools = document.querySelector(".reading-tools");
  const steps = tools.querySelectorAll("[data-step]");

  function refresh() {
    const { font, paper, size } = root.dataset;
    const activePaper = root.classList.contains("dark") ? "black" : paper;
    for (const input of tools.querySelectorAll("input")) {
      input.checked = input.value === (input.name === "font" ? font : activePaper);
    }
    for (const button of steps) {
      button.disabled = !sizes[sizes.indexOf(size) + Number(button.dataset.step)];
    }
  }
  function change(key, value) {
    root.dataset[key] = value;
    const { font, paper, size } = root.dataset;
    try {
      localStorage.setItem("reading", JSON.stringify({ font, paper, size }));
    } catch {}
    refresh();
  }
  refresh();
  for (const button of steps) {
    button.addEventListener("click", () => {
      change("size", sizes[sizes.indexOf(root.dataset.size) + Number(button.dataset.step)]);
    });
  }
  tools.addEventListener("change", (event) => {
    const { name, value } = event.target;
    if (name === "paper") setTheme(value === "black" ? "dark" : "light");
    if (value !== "black") change(name, value);
  });

  for (const button of document.querySelectorAll(".code-copy")) {
    let timeout;
    button.addEventListener("click", () => {
      const copied = copy(button.nextElementSibling.textContent);
      button.textContent = copied ? "Copied" : "Copy failed";
      clearTimeout(timeout);
      timeout = setTimeout(() => (button.textContent = "Copy"), 1200);
    });
  }

  const back = document.querySelector(".nav-back");
  // Returning through history preserves the filter and scroll position.
  const referrer = document.referrer ? new URL(document.referrer) : null;
  if (
    referrer?.origin === location.origin &&
    referrer.pathname === "/posts" &&
    history.length > 1
  ) {
    back.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.back();
    });
  }

  const header = document.querySelector(".site-header");
  const cover = document.querySelector(".post-cover");
  const title = cover.querySelector("h1");
  const rail = document.querySelector(".reading-rail");
  const lines = rail.querySelectorAll(".contents-lines > span");
  const links = [...rail.querySelectorAll(".contents-item")];
  const headings = links.map((link) => document.getElementById(link.hash.slice(1)));
  links.forEach((link, i) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, "", link.hash);
      headings[i].scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  });
  let current = -1;
  function update() {
    const beside = matchMedia("(min-width: 901px)").matches;
    header.toggleAttribute(
      "data-reading",
      beside ? scrollY > 60 : title.getBoundingClientRect().top < 48,
    );
    rail.toggleAttribute("data-over-photo", cover.getBoundingClientRect().bottom > innerHeight / 2);
    const next = headings.findLastIndex((h) => h.getBoundingClientRect().top < innerHeight * 0.35);
    if (current === next) return;
    lines[current]?.removeAttribute("data-current");
    links[current]?.removeAttribute("aria-current");
    current = next;
    lines[current]?.setAttribute("data-current", "");
    links[current]?.setAttribute("aria-current", "location");
  }
  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("pageshow", update);
}
