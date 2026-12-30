import { posts } from "virtual:posts";
import InterfaceIcon from "@components/InterfaceIcon";
import Print from "@components/Print";
import { currentChapter, pastChapters } from "@utils/career";

const previousEmployers = new Intl.ListFormat("en-US").format(
  pastChapters.map((chapter) => chapter.name),
);

export default function Index() {
  return (
    <div className="home">
      <section className="note wrap" aria-labelledby="intro-title">
        <h1 id="intro-title">Hi, I’m Gabe. My favorite work starts from zero.</h1>
        <p>
          I build frontend platforms and developer tools at {currentChapter.name}. Before that,{" "}
          {previousEmployers}. I also wire up small screens and sensors, and{" "}
          <a href="/posts">write down</a> what I learn.{" "}
          <a href="mailto:gabrieljcsapo@gmail.com">Say hello</a>.
        </p>
      </section>

      <ul className="desk" aria-label="From the blog">
        {posts.slice(0, 4).map((post, index) => (
          <li key={post.slug}>
            <Print
              post={post}
              sizes="(max-width: 700px) min(calc(66vw - 20px), 284px), (any-pointer: coarse) max(284px, calc(26vw - 20px)), clamp(120px, calc(20.2vw - 20px), 284px)"
              loading={index < 2 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : undefined}
            />
          </li>
        ))}
        <li className="desk-more">
          <a className="print" href="/posts">
            <span className="print-photo">
              More
              <InterfaceIcon name="arrow-right" size={26} />
            </span>
            <span className="print-caption">
              <span className="print-name">All {posts.length} posts</span>
            </span>
          </a>
        </li>
      </ul>
    </div>
  );
}
