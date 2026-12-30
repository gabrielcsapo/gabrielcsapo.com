import { useEffect, useState } from "react";

// Whether the middle of the window, where the reading tools float, has the cover photo behind it.
export function useOverPhoto() {
  const [over, setOver] = useState(true);

  useEffect(() => {
    const look = () => {
      const cover = document.querySelector(".post-cover")?.getBoundingClientRect();
      if (cover) setOver(cover.bottom > window.innerHeight / 2);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, []);
  return over;
}
