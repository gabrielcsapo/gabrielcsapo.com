import InterfaceIcon from "@components/InterfaceIcon";
import { Link, NavLink } from "react-router-dom";
import { useTheme } from "./ThemeProvider";
export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="site-header">
      <nav className="wrap nav" aria-label="Main navigation">
        <Link className="wordmark" to="/">
          gjc<span>.</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/posts">Blog</NavLink>
          <a href="/gabriel-csapo-resume.pdf">Résumé</a>
          <button
            onClick={toggleTheme}
            className="theme-button"
            aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
          >
            <InterfaceIcon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </nav>
    </header>
  );
}
