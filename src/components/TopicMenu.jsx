import { posts } from "virtual:posts";
import InterfaceIcon from "@components/InterfaceIcon";
import Menu from "@components/Menu";

const counts = {};
for (const { topic } of posts) counts[topic] = (counts[topic] ?? 0) + 1;
const topics = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));

export default function TopicMenu() {
  return (
    <Menu
      label="Topic: all"
      side="below menu-topic"
      icon={
        <>
          <span>All topics</span>
          <InterfaceIcon name="chevron-down" size={16} />
        </>
      }
    >
      {["", ...topics].map((name) => (
        <a
          key={name}
          className="menu-item"
          data-topic={name}
          href={name ? `/posts?topic=${encodeURIComponent(name)}` : "/posts"}
        >
          {name || "All topics"}
        </a>
      ))}
    </Menu>
  );
}
