import { useEffect, useState } from "react";

// Whether the open post has been scrolled past its title, so the header should hold it instead.
export function usePastTitle(slug) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    if (!slug) return;
    // Beside the words the title stays put, so any real scroll counts; above them it has to
    // reach the header first.
    const beside = window.matchMedia("(min-width: 901px)");
    const look = () => {
      const top = document.querySelector(".post-title h1")?.getBoundingClientRect().top;
      setPast(top !== undefined && (beside.matches ? window.scrollY > 60 : top < 48));
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
      setPast(false);
    };
  }, [slug]);
  return past;
}
