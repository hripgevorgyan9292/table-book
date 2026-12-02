import { createContext, useContext, useEffect, useState } from "react";
import { useLanguage } from "./i18n/LanguageContext.jsx";

function initialTheme() {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  return saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}

const ThemeContext = createContext(null);

// Բաց/մուգ ռեժիմը. style.css-ը կարդում է <html data-theme="...">-ը
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { t } = useLanguage();
  const label = theme === "dark" ? t("themeLight") : t("themeDark");
  return (
    <button className="theme-toggle" id="themeToggle" type="button" aria-label={label} onClick={toggleTheme}>
      {theme === "dark" ? "☀️" : "🌙"}
      <span className="btn-label"> {label}</span>
    </button>
  );
}
