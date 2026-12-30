import Menu from "@components/Menu";
import SearchDialog from "@components/SearchDialog";
import Navbar from "@components/Navbar";
import SocialIcon from "@components/SocialIcon";

const elsewhere = [
  ["github", "GitHub", "https://github.com/gabrielcsapo"],
  ["linkedin", "LinkedIn", "https://www.linkedin.com/in/gabrielcsapo/"],
  ["email", "Email", "mailto:gabrieljcsapo@gmail.com"],
];

export default function Layout({ children, slug, post }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar slug={slug} post={post} />
      <main id="main">{children}</main>
      <footer className="wrap footer">
        <div className="footer-meta">
          <span className="footer-name">© {new Date().getFullYear()} Gabriel J. Csapo</span>
          <span className="footer-sep" aria-hidden="true">
            ·
          </span>
          <span>New&nbsp;York&nbsp;City&nbsp;area</span>
        </div>
        <Menu label="Find me elsewhere" icon="at" side="above">
          {elsewhere.map(([icon, name, href]) => (
            <a key={icon} className="menu-item" href={href}>
              <SocialIcon name={icon} />
              {name}
            </a>
          ))}
        </Menu>
      </footer>
      <SearchDialog />
    </>
  );
}
