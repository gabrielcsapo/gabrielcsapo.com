import { Link } from "react-router-dom";
import fog from "../assets/places/fog.jpg";
import { Photo } from "@components/Print";
import { useTitle } from "@utils/useTitle";

export default function NotFound() {
  useTitle("Page not found — Gabriel J. Csapo", "There’s no page at this address.");
  return (
    <section className="lost wrap" aria-labelledby="not-found-title">
      <div className="note">
        <h1 id="not-found-title">This page is lost in the fog</h1>
        <p>
          It may have moved, or it was never here. Head <Link to="/">home</Link>, or look through{" "}
          <Link to="/posts">the blog</Link>.
        </p>
      </div>
      <div className="print">
        <Photo
          photo={fog}
          alt="The top of a bridge tower, the rest hidden in fog"
          sizes="(max-width: 700px) calc(100vw - 60px), 420px"
          loading="eager"
          fetchPriority="high"
        />
        <span className="print-caption">
          <span className="print-name">404</span>
          <span className="print-detail">Page not found</span>
        </span>
      </div>
    </section>
  );
}
