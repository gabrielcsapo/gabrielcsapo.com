import "./client/menus.js";
import { observeMedia } from "./client/media.js";
import { archive } from "./client/archive.js";

const root = document.documentElement;
const media = matchMedia("(prefers-color-scheme: dark)");
function applyTheme(theme) {
  const dark = theme === "dark" || (theme !== "light" && media.matches);
  root.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]').content = dark ? "#000000" : "#ffffff";
  const paper = document.querySelector(".reading-paper");
  if (paper) {
    for (const input of paper.querySelectorAll("input"))
      input.checked = input.value === (dark ? "black" : root.dataset.paper);
  }
}

function setTheme(theme) {
  applyTheme(theme);
  try {
    localStorage.setItem("user-theme", theme);
  } catch {}
}
function syncTheme() {
  let theme;
  try {
    theme = localStorage.getItem("user-theme");
  } catch {}
  applyTheme(theme);
}
for (const button of document.querySelectorAll("[data-theme]")) {
  button.addEventListener("click", () => setTheme(button.dataset.theme));
}
media.addEventListener("change", syncTheme);
window.addEventListener("storage", syncTheme);
window.addEventListener("pageshow", syncTheme);

const grid = document.querySelector(".post-grid");
if (grid) archive(grid);
observeMedia();
if (document.querySelector(".post"))
  import("./client/reading.js").then(({ reading }) => reading(setTheme));

const search = document.querySelector(".search-button");
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
search.title = `Search (${isMac ? "⌘K" : "Ctrl K"} or /)`;
const dialog = document.querySelector(".search-dialog");
const input = dialog.querySelector("input");
dialog.querySelector(".search-esc").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
function openSearch() {
  dialog.showModal();
  input.select();
  import("./client/search.js").catch(() => {
    dialog.querySelector(".search-label").textContent =
      "Could not load search. Try reloading the page.";
  });
}
search.addEventListener("click", openSearch);
window.addEventListener("keydown", (event) => {
  const shortcut = event.key === "k" && (isMac ? event.metaKey : event.ctrlKey);
  const slash =
    event.key === "/" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.target.closest("input,textarea,select,[contenteditable]");
  if (shortcut || slash) {
    event.preventDefault();
    openSearch();
  }
});

// Match the clicked print to the next document's cover. Ordinary links and
// browser scroll restoration still work without cross-document transitions.
window.addEventListener("pageswap", (event) => {
  if (!event.viewTransition || !event.activation?.entry) return;
  const url = event.activation.entry.url;
  const link = [...document.querySelectorAll("a[data-post]")].find((a) => a.href === url);
  if (!link) return;
  const photo = link.querySelector(".print-photo");
  const cover = document.querySelector(".post-cover .print-photo");
  if (cover) cover.style.viewTransitionName = "none";
  photo.style.viewTransitionName = "post-photo";
  event.viewTransition.finished.finally(() => {
    photo.style.viewTransitionName = "";
    if (cover) cover.style.viewTransitionName = "";
  });
});
