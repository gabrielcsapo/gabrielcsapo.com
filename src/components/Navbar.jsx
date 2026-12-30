import InterfaceIcon from "@components/InterfaceIcon";
import Menu from "@components/Menu";
import SearchIcon from "@components/SearchIcon";
import TopicMenu from "@components/TopicMenu";

export default function Navbar({ slug, post }) {
  return (
    <header className="site-header">
      <nav className="wrap nav" aria-label="Main navigation">
        {post && (
          <a
            href="/posts"
            className="nav-back"
            aria-label="Back to the blog"
            title="Back to the blog"
          >
            <InterfaceIcon name="arrow-left" size={20} />
          </a>
        )}
        <a className="wordmark" href="/" aria-label="Gabriel J. Csapo — Home">
          Gabriel J. Csapo
        </a>
        {post && <span className="nav-title">{post.name}</span>}
        <div className="nav-tools">
          {slug === "posts" && <TopicMenu />}
          <button
            type="button"
            className="search-button"
            aria-label="Search"
            title="Search (/)"
            aria-haspopup="dialog"
            aria-keyshortcuts="Meta+K Control+K /"
          >
            <SearchIcon size={18} />
          </button>
          <Menu label="Menu" icon="menu">
            <a
              className="menu-item"
              href="/posts"
              aria-current={slug === "posts" ? "page" : undefined}
            >
              <InterfaceIcon name="pencil" />
              Blog
            </a>
            <a
              className="menu-item"
              href="/resume"
              aria-current={slug === "resume" ? "page" : undefined}
            >
              <InterfaceIcon name="document" />
              Résumé
            </a>
            <hr />
            <button type="button" className="menu-item" data-theme="dark">
              <InterfaceIcon name="moon" />
              Dark theme
            </button>
            <button type="button" className="menu-item" data-theme="light">
              <InterfaceIcon name="sun" />
              Light theme
            </button>
          </Menu>
        </div>
      </nav>
      <noscript>
        <nav className="wrap">
          <a href="/posts">Blog</a> · <a href="/resume">Résumé</a>
        </nav>
      </noscript>
    </header>
  );
}
