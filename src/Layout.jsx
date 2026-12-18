import SocialIconLink from "@components/SocialIconLink";
import LinkedInLink from "@components/LinkedInLink";
import Navbar from "@components/Navbar";

export default function Layout({ children }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">{children}</main>
      <footer className="wrap footer">
        <div className="footer-meta">
          <span className="footer-name">© {new Date().getFullYear()} Gabriel J. Csapo</span>
          <span className="footer-sep" aria-hidden="true">
            ·
          </span>
          <span>New&nbsp;York&nbsp;City&nbsp;area</span>
        </div>
        <div className="footer-links">
          <SocialIconLink icon="github" href="https://github.com/gabrielcsapo" label="GitHub" />
          <LinkedInLink />
          <SocialIconLink icon="email" href="mailto:gabrieljcsapo@gmail.com" label="Email" />
        </div>
      </footer>
    </>
  );
}
