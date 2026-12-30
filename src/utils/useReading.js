import { useLayoutEffect, useState } from "react";

const KEY = "reading";
export const SIZES = ["small", "medium", "large", "larger"];
export const PAPERS = ["white", "sand", "sage", "sky"];
const usual = { font: "serif", size: "medium", paper: "white" };

function saved() {
  try {
    const reading = { ...usual, ...JSON.parse(localStorage.getItem(KEY)) };
    return PAPERS.includes(reading.paper) ? reading : { ...reading, paper: usual.paper };
  } catch {
    return usual;
  }
}

// How this visitor likes to read. It is remembered, and applies only while a post is open.
export function useReading() {
  const [reading, setReading] = useState(saved);

  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    Object.assign(dataset, reading);
    return () => {
      for (const name of Object.keys(usual)) delete dataset[name];
    };
  }, [reading]);

  const change = (part) => {
    const next = { ...reading, ...part };
    setReading(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage can be turned off; the choice then lasts until the page is left.
    }
  };
  return [reading, change];
}
