import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './styles/tokens.css'
import './styles/navigation.css'
import './styles/profile.css'
import './styles/file-tab.css'
import './styles/research.css'
import './styles/background.css'
import './styles/composition.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
