import { Link, useSearchParams } from "react-router-dom";
import { posts } from "virtual:posts";
import InterfaceIcon from "@components/InterfaceIcon";
import Menu from "@components/Menu";
import { canMove, move } from "@utils/moving";

// Topics, most written about first.
const counts = {};
for (const { topic } of posts) counts[topic] = (counts[topic] ?? 0) + 1;
const topics = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));

// Narrows the blog to one topic. The choice lives in the address (/posts?topic=Arduino), so it
// can be shared.
export default function TopicMenu() {
  const [params, setParams] = useSearchParams();
  const topic = params.get("topic") ?? "";

  const choose = (event, name) => {
    const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey);
    if (!plain || event.altKey || !canMove()) return;
    event.preventDefault();
    if (name === topic) return;
    move(
      "topic",
      () => setParams(name ? { topic: name } : {}, { replace: true, preventScrollReset: true }),
      () => document.querySelector(".blog")?.dataset.topic === name,
    );
  };

  return (
    <Menu
      label={`Topic: ${topic || "all"}`}
      side="below menu-topic"
      icon={
        <>
          {topic || "All topics"}
          <InterfaceIcon name="chevron-down" size={16} />
        </>
      }
      keepIcon
    >
      {["", ...topics].map((name) => (
        <Link
          key={name}
          className="menu-item"
          to={name ? `/posts?topic=${encodeURIComponent(name)}` : "/posts"}
          replace
          preventScrollReset
          aria-current={name === topic ? "page" : undefined}
          onClick={(event) => choose(event, name)}
        >
          {name || "All topics"}
        </Link>
      ))}
    </Menu>
  );
}
