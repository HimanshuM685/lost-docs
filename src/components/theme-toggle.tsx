'use client';
import { useEffect, useState } from 'react';
import { nextTheme, parseTheme, THEME_KEY, themeLabel, type ThemeChoice } from '@/lib/theme';

function apply(t: ThemeChoice) {
  const root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme;
  else root.dataset.theme = t;
}

/** Cycles Auto, Light, Dark. The saved choice was already applied by the head script before first paint. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeChoice>('auto');
  useEffect(() => {
    try { setTheme(parseTheme(localStorage.getItem(THEME_KEY))); } catch {}
  }, []);
  const next = nextTheme(theme);
  return (
    <button
      type="button"
      className={`theme-toggle is-${theme}`}
      aria-label={`Theme: ${themeLabel(theme)}. Switch to ${themeLabel(next)}`}
      onClick={() => {
        apply(next);
        setTheme(next);
        try { next === 'auto' ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, next); } catch {}
      }}
    >
      <span className="glyph" aria-hidden="true" />
      <span aria-live="polite">{themeLabel(theme)}</span>
    </button>
  );
}
