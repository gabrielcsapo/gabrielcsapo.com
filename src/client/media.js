// Native lazy loading can fetch the whole archive on the first screen.
function load(media) {
  if (media.tagName === "VIDEO") {
    media.muted = true;
    media.defaultMuted = true;
  }
  if (media.dataset.srcset) media.srcset = media.dataset.srcset;
  media.src = media.dataset.src;
  delete media.dataset.src;
  delete media.dataset.srcset;
}

export function observeMedia() {
  const media = document.querySelectorAll("[data-src]");
  if (!window.IntersectionObserver) return media.forEach(load);
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        load(entry.target.querySelector("img[data-src]") ?? entry.target);
      }
    },
    { rootMargin: "320px", scrollMargin: "0px 96px" },
  );
  media.forEach((element) => observer.observe(element.closest(".print-photo") ?? element));
}
