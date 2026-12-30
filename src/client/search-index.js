import MiniSearch from "minisearch";
import { data, options } from "virtual:posts-search";

const index = MiniSearch.loadJSON(data, options);

// Titles count most. Prefixes match as you type, and longer words allow a typo.
export function search(query) {
  return index.search(query, {
    boost: { name: 4, topic: 2, tags: 2, summary: 1.5 },
    prefix: true,
    fuzzy: (term) => (term.length > 4 ? 0.2 : false),
    combineWith: "AND",
  });
}
