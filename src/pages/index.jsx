import CareerPath from "@components/CareerPath";
import { useTitle } from "@utils/useTitle";

export default function Index() {
  useTitle(
    "Gabriel J. Csapo — Software Engineer",
    "Gabe Csapo is a software engineer who likes building useful tools and making complicated systems easier to work with.",
  );
  return (
    <section className="hero wrap" aria-labelledby="intro-title">
      <p className="kicker">Software engineer</p>
      <h1 id="intro-title">
        Hi, I’m <em>Gabe.</em>
      </h1>
      <p className="lede">
        I like building useful tools and making complicated systems easier to work with.
      </p>
      <div className="hero-links">
        <a className="button" href="mailto:gabrieljcsapo@gmail.com">
          Get in touch
        </a>
      </div>
      <CareerPath />
    </section>
  );
}
