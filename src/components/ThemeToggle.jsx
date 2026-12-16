import { useState } from 'react'

// index.html sets the first theme before the page appears: the visitor's last choice, or their system setting
const THEME_KEY = 'theme'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'light')
  const next = theme === 'light' ? 'dark' : 'light'

  function toggleTheme() {
    setTheme(next)
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(THEME_KEY, next) } catch { /* storage is blocked, so it isn't remembered */ }
  }

  return (
    <button type="button" onClick={toggleTheme} aria-label={`Switch to ${next} theme`}>
      {next === 'dark' ? 'Dark' : 'Light'}
    </button>
  )
}
