// Menus close on outside clicks, focus leaving, or Escape. The section list
// also opens on hover, with time to cross the gap between button and list.
for (const root of document.querySelectorAll(".menu")) {
  const button = root.querySelector(".menu-button");
  const card = root.querySelector(".menu-card");
  let closing;
  function show(open) {
    clearTimeout(closing);
    button.setAttribute("aria-expanded", String(open));
    card.hidden = !open;
  }
  const hover = (event) => root.hasAttribute("data-hover") && event.pointerType === "mouse";
  root.addEventListener("pointerenter", (event) => {
    if (hover(event)) show(true);
  });
  root.addEventListener("pointerleave", (event) => {
    if (hover(event)) closing = setTimeout(() => show(false), 400);
  });
  button.addEventListener("click", (event) => show(hover(event) || card.hidden));
  card.addEventListener("click", (event) => {
    if (event.target.closest("a") && !hover(event)) show(false);
  });
  for (const type of ["focusin", "pointerdown"]) {
    document.addEventListener(type, (event) => {
      if (!card.hidden && !root.contains(event.target)) show(false);
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !card.hidden) {
      show(false);
      button.focus();
    }
  });
  window.addEventListener("pagehide", () => show(false));
}
