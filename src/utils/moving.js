// Moves between views with the browser's own view transitions. Where those are missing, or the
// visitor prefers less motion, the same change simply happens at once.
const root = document.documentElement;

export const canMove = () =>
  Boolean(document.startViewTransition) &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The new view is drawn a moment after the address changes; hold the old picture until then.
async function until(ready, limit = 600) {
  const end = performance.now() + limit;
  while (!ready() && performance.now() < end) await wait(8);
}

// `kind` is on the page while it moves, so the styles can name the parts that travel.
export async function move(kind, change, ready) {
  if (!canMove()) {
    change();
    return;
  }
  const transition = document.startViewTransition(async () => {
    change();
    await until(ready);
    root.dataset.moving = kind;
    const photo = document.querySelector(".post-cover img");
    if (kind === "post" && photo) await Promise.race([photo.decode().catch(() => {}), wait(300)]);
  });
  if (kind !== "post") root.dataset.moving = kind;
  try {
    await transition.finished;
  } finally {
    delete root.dataset.moving;
  }
}
