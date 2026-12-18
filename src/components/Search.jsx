import { lazy, Suspense, useEffect, useState } from "react";
import SearchIcon from "@components/SearchIcon";

// The dialog, its search library and the posts' text load the first time someone reaches
// for search, so they stay out of every page's first download.
const loadDialog = () => import("./SearchDialog");
const SearchDialog = lazy(loadDialog);

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");

// The header's Search button. ⌘K (Ctrl K elsewhere) or "/" opens it from anywhere.
export default function Search() {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const show = () => {
    setUsed(true);
    setOpen(true);
  };

  useEffect(() => {
    const onKey = (event) => {
      const shortcut = event.key === "k" && (isMac ? event.metaKey : event.ctrlKey);
      const slash =
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]");
      if (!shortcut && !slash) return;
      event.preventDefault();
      setUsed(true);
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        className="search-button"
        aria-haspopup="dialog"
        aria-keyshortcuts={isMac ? "Meta+K /" : "Control+K /"}
        onClick={show}
        onPointerEnter={loadDialog}
        onFocus={loadDialog}
      >
        <SearchIcon size={17} />
        <span className="search-button-label">Search</span>
        <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      {used && (
        <Suspense>
          <SearchDialog open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
