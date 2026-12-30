import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Menu from "@components/Menu";

const idFrom = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Sits after a post's body, so it runs once the body has arrived: gives each section an
// address and hands the list of them over.
export function FindSections({ onFound }) {
  useLayoutEffect(() => {
    const used = new Set();
    const sections = [...document.querySelectorAll(".prose h2")].map((heading) => {
      const base = idFrom(heading.textContent) || "section";
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      heading.id = id;
      return { id, name: heading.textContent };
    });
    onFound(sections);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [onFound]);
  return null;
}

// The sections of a post as a stack of lines, one for each, that opens to their names. The line
// of the section being read is the long one.
export default function Contents({ sections }) {
  const { state } = useLocation();
  const [current, setCurrent] = useState();

  useEffect(() => {
    const look = () => {
      const passed = sections.filter(
        ({ id }) => document.getElementById(id)?.getBoundingClientRect().top < innerHeight * 0.35,
      );
      setCurrent(passed.at(-1)?.id);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, [sections]);

  if (sections.length < 2) return null;
  const isCurrent = ({ id }) => id === current;
  return (
    <Menu
      label="In this post"
      side="beside"
      hover
      icon={
        <span className="contents-lines">
          {sections.map((section, i) => (
            <span
              key={section.id}
              style={{ "--i": i }}
              data-current={isCurrent(section) || undefined}
            />
          ))}
        </span>
      }
    >
      <nav aria-label="In this post">
        {sections.map((section, i) => (
          <Link
            key={section.id}
            style={{ "--i": i }}
            className="menu-item contents-item"
            to={{ hash: section.id }}
            replace
            state={state}
            aria-current={isCurrent(section) || undefined}
          >
            {section.name}
          </Link>
        ))}
      </nav>
    </Menu>
  );
}
