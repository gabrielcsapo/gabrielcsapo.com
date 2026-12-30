import Menu from "@components/Menu";

export default function Contents({ sections }) {
  if (sections.length < 2) return null;
  return (
    <Menu
      label="In this post"
      side="beside"
      hover
      icon={
        <span className="contents-lines">
          {sections.map((section, i) => (
            <span key={section.id} style={{ "--i": i }} />
          ))}
        </span>
      }
    >
      <nav aria-label="In this post">
        {sections.map((section, i) => (
          <a
            key={section.id}
            style={{ "--i": i }}
            className="menu-item contents-item"
            href={`#${section.id}`}
          >
            {section.name}
          </a>
        ))}
      </nav>
    </Menu>
  );
}
