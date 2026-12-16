import { useState } from 'react'

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light')
  const next = theme === 'light' ? 'dark' : 'light'

  function toggleTheme() {
    setTheme(next)
    document.documentElement.dataset.theme = next
  }

  return (
    <button type="button" onClick={toggleTheme} aria-label={`Switch to ${next} theme`}>
      {next === 'dark' ? 'Dark' : 'Light'}
    </button>
  )
}
