export type ThemeChoice = 'auto' | 'light' | 'dark';
export const THEME_KEY = 'theme';

/** Anything that is not exactly light or dark means Auto (follow the OS). */
export const parseTheme = (v: unknown): ThemeChoice => (v === 'light' || v === 'dark' ? v : 'auto');

export const nextTheme = (t: ThemeChoice): ThemeChoice => (t === 'auto' ? 'light' : t === 'light' ? 'dark' : 'auto');

export const themeLabel = (t: ThemeChoice) => (t === 'auto' ? 'Auto' : t === 'light' ? 'Light' : 'Dark');

/**
 * Runs in <head> before first paint so there is no flash. Kept as a string so the static
 * site (007575.xyz) can paste the exact same snippet.
 */
export const THEME_BOOT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;
