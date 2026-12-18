import InterfaceIcon from "@components/InterfaceIcon";
import Search from "@components/Search";
import { Link, NavLink } from "react-router-dom";
import { useTheme } from "./ThemeProvider";

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="site-header">
      <nav className="wrap nav" aria-label="Main navigation">
        <Link className="wordmark" to="/" aria-label="Gabriel J. Csapo — Home">
          gjc<span>.</span>
        </Link>
        <div className="nav-links">
          <NavLink className="nav-item" to="/posts">
            Blog
          </NavLink>
          <a className="nav-item nav-external" href="/gabriel-csapo-resume.pdf">
            Résumé
            <InterfaceIcon name="arrow-up-right" size={13} />
          </a>
          <Search />
          <button
            type="button"
            onClick={toggleTheme}
            className="theme-button"
            aria-label={theme === "dark" ? "Switch to light paper" : "Switch to dark slate"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
          >
            <InterfaceIcon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </nav>
    </header>
  );
}
