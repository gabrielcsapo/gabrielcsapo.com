import { Link } from "react-router-dom";
import { useTitle } from "@utils/useTitle";

export default function NotFound() {
  useTitle("Page not found — Gabriel J. Csapo", "Whatever lived at this address moved on.");
  return (
    <section className="hero not-found wrap" aria-labelledby="not-found-title">
      <div className="not-found-ghost" aria-hidden="true">
        404
      </div>
      <p className="kicker">404 · Unmapped route</p>
      <h1 id="not-found-title">
        The path
        <br />
        <em>branched elsewhere.</em>
      </h1>
      <p className="lede">
        Whatever lived at this address moved on—or never existed in the first place.
      </p>
      <svg className="detour-mark" viewBox="0 0 360 76" aria-hidden="true">
        <line className="detour-solid" x1="6" y1="22" x2="118" y2="22" />
        <line className="detour-faded" x1="118" y1="22" x2="290" y2="22" />
        <path className="detour-solid" d="M 118 22 C 154 22, 166 58, 206 58 L 322 58" />
        <circle className="detour-dot" cx="6" cy="22" r="4.5" />
        <circle className="detour-dot detour-dot-clay" cx="118" cy="22" r="5.5" />
        <circle className="detour-dot detour-dot-blue" cx="322" cy="58" r="6" />
      </svg>
      <div className="hero-links">
        <Link className="button" to="/">
          Back to home
        </Link>
      </div>
    </section>
  );
}
