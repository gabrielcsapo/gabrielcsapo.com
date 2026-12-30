import React, { createContext, useState, useEffect, useContext } from "react";

const ThemeContext = createContext();

const THEME_COLOR = {
  light: "#ffffff",
  dark: "#000000",
};

function getInitialTheme(explicitTheme) {
  if (explicitTheme) return explicitTheme;
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem("user-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export const ThemeProvider = ({ children, theme }) => {
  const [currentTheme, setCurrentTheme] = useState(() => getInitialTheme(theme));

  const applyTheme = (newTheme) => {
    const resolved = newTheme === "dark" ? "dark" : "light";
    document.documentElement.classList.toggle("dark", resolved === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[resolved]);
    setCurrentTheme(resolved);
  };

  useEffect(() => {
    applyTheme(getInitialTheme(theme));

    const handleThemeChange = (event) => {
      if (event.key === "user-theme" && event.newValue) {
        applyTheme(event.newValue);
      }
    };

    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const handleSystemChange = (event) => {
      if (!theme && !localStorage.getItem("user-theme")) {
        applyTheme(event.matches ? "dark" : "light");
      }
    };

    window.addEventListener("storage", handleThemeChange);
    media?.addEventListener?.("change", handleSystemChange);
    return () => {
      window.removeEventListener("storage", handleThemeChange);
      media?.removeEventListener?.("change", handleSystemChange);
    };
  }, [theme]);

  // A theme someone picks is remembered; until then the site follows their system.
  const setTheme = (newTheme) => {
    localStorage.setItem("user-theme", newTheme);
    applyTheme(newTheme);
  };
  const toggleTheme = () => setTheme(currentTheme === "light" ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ theme: currentTheme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
