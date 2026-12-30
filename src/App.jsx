import { lazy, Suspense, useLayoutEffect, useRef } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { ThemeProvider } from "@components/ThemeProvider";
import { canMove } from "@utils/moving";
import Layout from "./Layout";
import Index from "./pages/index";
import NotFound from "./pages/*.jsx";

// Loaded on demand, so the blog, résumé diagram, and posts' bodies stay out of the homepage's download.
const Posts = lazy(() => import("./pages/posts/index"));
const Resume = lazy(() => import("./pages/resume"));
const Post = lazy(() => import("./pages/posts/Post"));

// How far down each visited page was, by its place in the history.
const places = new Map();

// A new page starts at its top; going back returns to where you were.
function ScrollToLocation() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const shown = useRef(null);

  useLayoutEffect(() => {
    // Changing only the subject on the blog keeps the page where it is.
    const samePage = shown.current === pathname;
    shown.current = pathname;
    if (hash) {
      const behavior = samePage && canMove() ? "smooth" : "auto";
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior });
    } else if (type === "POP") {
      if (places.has(key)) window.scrollTo(0, places.get(key));
    } else if (!samePage) window.scrollTo(0, 0);

    const remember = () => places.set(key, window.scrollY);
    remember();
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [pathname, hash, key, type]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ScrollToLocation />
        <Layout>
          <Suspense>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/posts" element={<Posts />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/:slug" element={<Post />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </ThemeProvider>
  );
}
