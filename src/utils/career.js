export const chapters = [
  {
    id: "ebay",
    name: "eBay",
    years: "2014 – 2015",
    role: "Software Engineering Intern",
    place: "San Jose, CA",
    lead: "First trip west.",
    story:
      "Built and ran Be the Customer, an internal purchasing platform for employees, alongside two fellow interns—then kept operating it remotely after heading back east to finish school.",
    notes: ["Internal tools", "California ↔ New Jersey"],
  },
  {
    id: "paypal",
    name: "PayPal",
    years: "2015 – 2018",
    role: "Software Engineer",
    place: "San Jose, CA",
    lead: "Where platform work took hold.",
    story:
      "Started on guest checkout before moving into shared web infrastructure—building TypeScript and Node.js services (TyphonJS, KrakenJS), localization libraries, and CI/CD pipelines across PayPal.",
    notes: ["TypeScript & Node.js", "Localization", "CI/CD pipelines"],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    years: "2018 – 2025",
    role: "Staff Software Engineer · Flagship Infrastructure",
    place: "California & New York",
    lead: "Architecture for a thousand engineers.",
    story:
      "Designed a React Server Components router from scratch for LinkedIn.com and internal apps moving off Ember, and led client architecture for a multi-year, company-wide shift from REST to GraphQL.",
    notes: ["React Server Components", "REST → GraphQL", "1,000+ engineers"],
  },
  {
    id: "vanta",
    name: "Vanta",
    now: true,
    years: "2025 – Present",
    role: "Senior Software Engineer · Frontend Platform",
    place: "New York City area",
    lead: "Making 300 engineers faster.",
    story:
      "Built gqlts to drop GraphQL codegen from 90 seconds to 10 milliseconds (and trim ~40 MB from the bundle), created i18nts to localize 350,000 words of product copy, and wrote lintrs to cut full-repo linting from 23 minutes to 4 minutes.",
    notes: ["gqlts · 90s → 10ms", "i18nts · 350k words", "lintrs · 23m → 4m"],
  },
];

export const currentChapter = chapters.find((chapter) => chapter.now) ?? chapters.at(-1);
export const pastChapters = chapters.filter((chapter) => !chapter.now).reverse();
