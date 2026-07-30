/**
 * Theme Context
 * -------------------------------------------------
 * Manages light / dark mode across the entire app.
 * – Persists choice in localStorage under 'pos-theme'.
 * – Falls back to the user's OS preference on first visit.
 * – Toggles the 'dark' class on <html> for Tailwind CSS.
 */

import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(undefined);

/** Determine the initial theme value */
function getInitialTheme() {
  // Check localStorage first
  const stored = localStorage.getItem('pos-theme');
  if (stored === 'dark' || stored === 'light') return stored;

  // Fall back to OS preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  // Sync <html> class + localStorage whenever theme changes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('pos-theme', theme);
  }, [theme]);

  /** Toggle between light ↔ dark */
  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/** Convenience hook – throws if used outside the provider */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (ctx === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

export default ThemeContext;
