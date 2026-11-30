const STORAGE_KEY = 'theme'

// Inlined into <head> so the right theme is applied before first paint.
// Explicit choice in localStorage wins; otherwise follow the OS preference.
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`

export function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark')
    try {
        localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light')
    } catch {
        // storage unavailable (private mode, blocked) — theme still applies for this page
    }
}
