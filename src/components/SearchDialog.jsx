import SearchIcon from "@components/SearchIcon";

// The shell is ready immediately. Its search module loads on the first open.
export default function SearchDialog() {
  return (
    <dialog className="search-dialog" aria-label="Search posts">
      <div className="search-panel">
        <div className="search-field">
          <SearchIcon size={18} />
          <input
            type="text"
            role="combobox"
            aria-label="Search posts"
            aria-expanded="true"
            aria-controls="search-results"
            aria-autocomplete="list"
            placeholder="Search writing and hardware notes…"
            autoComplete="off"
            spellCheck="false"
          />
          <button type="button" className="search-clear" aria-label="Clear search" hidden>
            Clear
          </button>
          <button type="button" className="search-esc" aria-label="Close search">
            <span className="on-keyboard">esc</span>
            <span className="on-touch">Close</span>
          </button>
        </div>
        <p className="search-label" aria-live="polite">
          Loading posts…
        </p>
        <ul id="search-results" className="search-results" role="listbox" />
        <template>
          <li role="option">
            <div className="result-header">
              <span className="result-name" />
              <span className="result-meta">
                <span className="result-topic" />
                <span className="result-dot" aria-hidden="true">
                  ·
                </span>
                <time />
              </span>
            </div>
            <span className="result-snippet" />
          </li>
        </template>
        <div className="search-empty" role="status" hidden>
          <p>
            No posts matching <strong />
          </p>
          <span>Try a component name, sensor, or topic like Arduino or ESP32.</span>
        </div>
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
