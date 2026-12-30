import { Link } from "react-router-dom";
import { posts } from "virtual:posts";
import InterfaceIcon from "@components/InterfaceIcon";
import Print from "@components/Print";
import { currentChapter, pastChapters } from "@utils/career";
import { useTitle } from "@utils/useTitle";

const previousEmployers = new Intl.ListFormat("en-US").format(
  pastChapters.map((chapter) => chapter.name),
);

// On the desk: the newest posts, newest first. The last place is for everything else.
const onDesk = posts.slice(0, 4);

export default function Index() {
  useTitle(
    "Gabriel J. Csapo — Platform Engineer",
    "Gabe Csapo builds frontend platforms, frameworks, and developer tools—currently at Vanta, previously at LinkedIn, PayPal, and eBay.",
  );

  return (
    <div className="home">
      <section className="note wrap" aria-labelledby="intro-title">
        <h1 id="intro-title">Hi, I’m Gabe. My favorite work starts from zero.</h1>
        <p>
          I build frontend platforms and developer tools at {currentChapter.name}. Before that,{" "}
          {previousEmployers}. I also wire up small screens and sensors, and{" "}
          <Link to="/posts">write down</Link> what I learn.{" "}
          <a href="mailto:gabrieljcsapo@gmail.com">Say hello</a>.
        </p>
      </section>

      <ul className="desk" aria-label="From the blog">
        {onDesk.map((post, index) => (
          <li key={post.slug}>
            <Print
              post={post}
              sizes="(max-width: 700px) calc(66vw - 20px), clamp(120px, calc(20.2vw - 20px), 284px)"
              loading="eager"
              fetchPriority={index === 0 ? "high" : undefined}
            />
          </li>
        ))}
        <li className="desk-more">
          <Link className="print" to="/posts">
            <span className="print-photo">
              More
              <InterfaceIcon name="arrow-right" size={26} />
            </span>
            <span className="print-caption">
              <span className="print-name">All {posts.length} posts</span>
            </span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
