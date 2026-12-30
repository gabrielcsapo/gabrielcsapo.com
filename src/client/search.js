import recent from "virtual:posts-recent";

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const escape = (term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordsOf = (terms) => new RegExp(`\\b(${terms.map(escape).join("|")})\\b`, "gi");

const dialog = document.querySelector(".search-dialog");
const input = dialog.querySelector("input");
const label = dialog.querySelector(".search-label");
const list = dialog.querySelector("ul");
const empty = dialog.querySelector(".search-empty");
const clear = dialog.querySelector(".search-clear");
const template = dialog.querySelector("template");
let active;
let search;
let loading;

function highlight(element, text, terms) {
  if (!terms.length) {
    element.textContent = text;
    return;
  }
  text.split(wordsOf(terms)).forEach((part, i) => {
    if (i % 2) {
      const mark = document.createElement("mark");
      mark.textContent = part;
      element.append(mark);
    } else element.append(part);
  });
}

function select(i, scroll = false) {
  list.children[active]?.setAttribute("aria-selected", "false");
  active = i;
  const item = list.children[i];
  if (!item) return input.removeAttribute("aria-activedescendant");
  item.setAttribute("aria-selected", "true");
  input.setAttribute("aria-activedescendant", item.id);
  if (scroll) item.scrollIntoView({ block: "nearest" });
}

function render() {
  const query = input.value.trim();
  clear.hidden = !query;
  if (query && !search) {
    list.replaceChildren();
    select(0);
    empty.hidden = true;
    label.textContent = "Searching…";
    // Read the latest input after loading, including a possible Clear.
    loading ??= import("./search-index.js")
      .then((module) => {
        search = module.search;
        render();
      })
      .catch(() => {
        loading = null;
        if (input.value.trim())
          label.textContent = "Could not load search. Try reloading the page.";
      });
    return;
  }
  const results = query ? search(query) : recent;
  const count = results.length;
  empty.hidden = Boolean(count);
  empty.querySelector("strong").textContent = `“${query}”`;
  label.textContent = !query
    ? "Recent posts"
    : count
      ? `${count} ${count === 1 ? "result" : "results"}`
      : "";
  list.hidden = !count;
  list.classList.toggle("is-searching", Boolean(query));
  list.replaceChildren();
  results.forEach(({ id, name, topic, date, summary, terms = [] }, i) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.id = `result-${i}`;
    item.setAttribute("aria-selected", "false");
    const time = item.querySelector("time");
    time.dateTime = date;
    time.textContent = shortDate.format(new Date(date));
    highlight(item.querySelector(".result-name"), name, terms);
    highlight(item.querySelector(".result-topic"), topic, terms);
    // For matches outside the excerpt, show the matching terms alongside it.
    const matches = terms.length && !wordsOf(terms).test(`${name} ${topic} ${summary}`);
    const snippet = matches ? `${terms.slice(0, 3).join(", ")} · ${summary}` : summary;
    highlight(item.querySelector(".result-snippet"), snippet, terms);
    item.addEventListener("mousemove", () => select(i));
    item.addEventListener("click", () => {
      dialog.close();
      location.assign(`/${id}`);
    });
    list.append(item);
  });
  select(0, true);
}

input.addEventListener("input", render);
input.addEventListener("keydown", (event) => {
  const count = list.children.length;
  if (!count) return;
  if (event.key === "Enter") list.children[active].click();
  else if (event.key === "ArrowDown") select((active + 1) % count, true);
  else if (event.key === "ArrowUp") select((active + count - 1) % count, true);
  else return;
  event.preventDefault();
});
clear.addEventListener("click", () => {
  input.value = "";
  render();
  input.focus();
});
render();
