import sanJose from "../assets/places/downtown-san-jose.jpg";
import goldenGate from "../assets/places/golden-gate.jpg";
import newYork from "../assets/places/new-york.jpg";
import hills from "../assets/places/san-jose-hills.jpg";
import { Photo } from "@components/Print";
import { chapters } from "@utils/career";
import { useTitle } from "@utils/useTitle";

// A photo of each place I worked, and what it shows.
const photos = {
  ebay: [hills, "Golden hills above San Jose"],
  paypal: [sanJose, "Downtown San Jose from above, with palms along the park"],
  linkedin: [goldenGate, "The Golden Gate Bridge running into fog"],
  vanta: [newYork, "The Empire State Building across the East River"],
};

export default function Resume() {
  useTitle(
    "Résumé — Gabriel J. Csapo",
    "A decade building frontend platforms, frameworks, and developer tools across Vanta, LinkedIn, PayPal, and eBay.",
  );

  return (
    <>
      <section className="note wrap" aria-labelledby="resume-title">
        <h1 id="resume-title">Where I’ve built</h1>
        <p>
          A decade of frontend platforms, frameworks, and developer infrastructure, from San Jose to
          New York. There’s a <a href="/gabriel-csapo-resume.pdf">PDF</a> to take with you, or{" "}
          <a href="mailto:gabrieljcsapo@gmail.com">say hello</a>.
        </p>
      </section>

      <ol className="chapters wrap" aria-label="Where I’ve worked, latest first">
        {chapters.toReversed().map((chapter, index) => (
          <li key={chapter.id} className="chapter">
            <div className="print">
              <Photo
                photo={photos[chapter.id][0]}
                alt={photos[chapter.id][1]}
                sizes="(max-width: 700px) calc(100vw - 60px), (max-width: 960px) 280px, 360px"
                loading={index < 2 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : undefined}
              />
              <span className="print-caption">
                <span className="print-name">{chapter.place}</span>
                <span className="print-detail">{chapter.years}</span>
              </span>
            </div>
            <div>
              <h2>{chapter.name}</h2>
              <p className="chapter-role">{chapter.role}</p>
              <p className="chapter-story">
                <strong>{chapter.lead}</strong> {chapter.story}
              </p>
              <ul className="chapter-notes" aria-label="Highlights">
                {chapter.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <p className="photo-credit wrap">
        Downtown San Jose photo by{" "}
        <a href="https://commons.wikimedia.org/wiki/File:Downtown_san_jose_south_market_st_(cropped2).jpg">
          XAtsukex
        </a>
        , <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>, resized.
      </p>
    </>
  );
}
