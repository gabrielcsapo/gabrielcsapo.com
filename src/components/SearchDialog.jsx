import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import MiniSearch from "minisearch";
import { posts } from "virtual:posts";
import SearchIcon from "@components/SearchIcon";

const RECENT = 5;
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Titles count most, then subjects and tags, then the words of the post. Words match as
// you type them ("touch" finds "touchscreen"), and longer ones forgive a typo.
function buildIndex(texts) {
  const index = new MiniSearch({
    idField: "slug",
    fields: ["name", "topic", "tags", "summary", "text"],
    extractField: (post, field) => (field === "tags" ? post.tags.join(" ") : post[field]),
    searchOptions: {
      boost: { name: 4, topic: 2, tags: 2, summary: 1.5 },
      prefix: true,
      fuzzy: (term) => (term.length > 4 ? 0.2 : false),
      combineWith: "AND",
    },
  });
  index.addAll(posts.map((post) => ({ ...post, text: texts?.[post.slug] ?? "" })));
  return index;
}

const bySlug = Object.fromEntries(posts.map((post) => [post.slug, post]));
const escape = (term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordsOf = (terms) => new RegExp(`\\b(${terms.map(escape).join("|")})\\b`, "gi");

// Marks every matched word. The pattern's one group keeps the matches in the split.
function Highlight({ text, terms }) {
  if (!terms.length) return text;
  return text.split(wordsOf(terms)).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

// The stretch of a post around its first matched word, cut at words on both ends.
function snippetOf(text, terms, length = 150) {
  const at = text.search(wordsOf(terms));
  if (at < 0) return null;
  let start = Math.max(0, at - 46);
  if (start > 0) start = text.indexOf(" ", start) + 1;
  let end = Math.min(text.length, start + length);
  if (end < text.length) end = text.lastIndexOf(" ", end);
  return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
}

// A search box over every post, opened from the header. Its index is built in the browser
// from text written at build time, so it needs no server. With nothing typed it offers the
// newest posts.
export default function SearchDialog({ open, onClose }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const list = useRef(null);
  const id = useId();
  const navigate = useNavigate();
  const [texts, setTexts] = useState(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    let current = true;
    import("virtual:posts-search").then(({ default: loaded }) => current && setTexts(loaded));
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) {
      element.showModal();
      input.current.select();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const index = useMemo(() => buildIndex(texts), [texts]);
  const searching = query.trim().length > 0;
  const results = useMemo(
    () =>
      searching
        ? index.search(query).map(({ id, terms }) => ({ post: bySlug[id], terms }))
        : posts.slice(0, RECENT).map((post) => ({ post, terms: [] })),
    [index, query, searching],
  );

  // Keeps the chosen row in view as the arrow keys move through a long list.
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (post) => {
    dialog.current.close();
    navigate(`/${post.slug}`);
  };

  const onKeyDown = (event) => {
    const last = results.length - 1;
    if (event.key === "ArrowDown") setActive((i) => (i >= last ? 0 : i + 1));
    else if (event.key === "ArrowUp") setActive((i) => (i <= 0 ? last : i - 1));
    else if (event.key === "Enter" && results[active]) go(results[active].post);
    else return;
    event.preventDefault();
  };

  const optionId = (i) => `${id}-option-${i}`;
  return (
    <dialog
      ref={dialog}
      className="search-dialog"
      aria-label="Search posts"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div className="search-panel">
        <div className="search-field">
          <SearchIcon size={18} />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-label="Search posts"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={results[active] ? optionId(active) : undefined}
            aria-autocomplete="list"
            placeholder="Search writing and hardware notes…"
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          {searching && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setActive(0);
                input.current?.focus();
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="search-esc"
            aria-label="Close search"
            onClick={() => dialog.current.close()}
          >
            <span className="on-keyboard">esc</span>
            <span className="on-touch">Close</span>
          </button>
        </div>

        <p className="search-label" aria-live="polite">
          {!searching
            ? "Recent posts"
            : results.length
              ? `${results.length} ${results.length === 1 ? "result" : "results"}`
              : ""}
        </p>

        {results.length ? (
          <ul
            ref={list}
            id={`${id}-list`}
            className={`search-results${searching ? " is-searching" : ""}`}
            role="listbox"
          >
            {results.map(({ post, terms }, i) => (
              <li
                key={post.slug}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                onClick={() => go(post)}
                onMouseMove={() => i !== active && setActive(i)}
              >
                <div className="result-header">
                  <span className="result-name">
                    <Highlight text={post.name} terms={terms} />
                  </span>
                  <span className="result-meta">
                    <span className="result-topic">
                      <Highlight text={post.topic} terms={terms} />
                    </span>
                    <span className="result-dot" aria-hidden="true">
                      ·
                    </span>
                    <time dateTime={post.date}>{shortDate.format(new Date(post.date))}</time>
                  </span>
                </div>
                <span className="result-snippet">
                  <Highlight
                    text={
                      (terms.length && snippetOf(texts?.[post.slug] ?? "", terms)) || post.summary
                    }
                    terms={terms}
                  />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="search-empty" role="status">
            <p>
              No posts matching <strong>“{query.trim()}”</strong>
            </p>
            <span>Try a component name, sensor, or topic like Arduino or ESP32.</span>
          </div>
        )}

        <p className="search-help" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>esc</kbd> dismiss
          </span>
        </p>
      </div>
    </dialog>
  );
}
