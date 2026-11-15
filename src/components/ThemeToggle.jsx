import { useState } from 'react'

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light')       
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)                             
    document.documentElement.dataset.theme = next  
  }

  return (
    <button onClick={toggleTheme} className="theme-toggle">
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  )
}