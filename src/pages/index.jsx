import CareerPath from "@components/CareerPath";
import { useTitle } from "@utils/useTitle";

export default function Index() {
  useTitle(
    "Gabriel J. Csapo — Platform Engineer",
    "Gabe Csapo builds frontend platforms, frameworks, and developer tools—currently at Vanta, previously at LinkedIn, PayPal, and eBay.",
  );

  return (
    <div className="home">
      <section className="hero wrap" aria-labelledby="intro-title">
        <div className="hero-intro">
          <p className="kicker">Gabriel J. Csapo · Platform Engineer</p>
          <h1 id="intro-title">
            I’m Gabe. I build tools
            <br />
            <em>other engineers live in.</em>
          </h1>
          <p className="lede">
            For the past decade—across <strong>Vanta</strong>, <strong>LinkedIn</strong>,{" "}
            <strong>PayPal</strong>, and <strong>eBay</strong>—I’ve designed frontend platforms,
            frameworks, and developer infrastructure: the quiet foundations that help large teams
            ship with confidence.
          </p>
          <div className="hero-links">
            <a className="button" href="mailto:gabrieljcsapo@gmail.com">
              Get in touch
            </a>
          </div>
        </div>

        <CareerPath />
      </section>
    </div>
  );
}
