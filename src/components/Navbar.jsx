import BackToBlog from "@components/BackToBlog";
import InterfaceIcon from "@components/InterfaceIcon";
import Menu from "@components/Menu";
import Search from "@components/Search";
import TopicMenu from "@components/TopicMenu";
import { usePastTitle } from "@utils/usePastTitle";
import { Link, NavLink, useMatch } from "react-router-dom";
import { posts } from "virtual:posts";
import { useTheme } from "./ThemeProvider";

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const slug = useMatch("/:slug")?.params.slug;
  const onBlog = useMatch("/posts");
  const post = posts.find((candidate) => candidate.slug === slug);
  // A post has the way back beside it, and its title takes the place of the name while it is read.
  const pastTitle = usePastTitle(post?.slug);
  const reading = Boolean(post) && pastTitle;
  return (
    <header className="site-header" data-reading={reading || undefined}>
      <nav className="wrap nav" aria-label="Main navigation">
        {post && (
          <BackToBlog className="nav-back" aria-label="Back to the blog" title="Back to the blog">
            <InterfaceIcon name="arrow-left" size={20} />
          </BackToBlog>
        )}
        {reading ? (
          <span className="nav-title">{post.name}</span>
        ) : (
          <Link className="wordmark" to="/" aria-label="Gabriel J. Csapo — Home">
            Gabriel J. Csapo
          </Link>
        )}
        <div className="nav-tools">
          {onBlog && <TopicMenu />}
          <Search />
          <Menu label="Menu" icon="menu">
            <NavLink className="menu-item" to="/posts">
              <InterfaceIcon name="pencil" />
              Blog
            </NavLink>
            <NavLink className="menu-item" to="/resume">
              <InterfaceIcon name="document" />
              Résumé
            </NavLink>
            <hr />
            <button type="button" className="menu-item" onClick={toggleTheme}>
              <InterfaceIcon name={theme === "dark" ? "sun" : "moon"} />
              {theme === "dark" ? "Light theme" : "Dark theme"}
            </button>
          </Menu>
        </div>
      </nav>
    </header>
  );
}
