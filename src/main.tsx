import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles/global.css'

// Modo leve: em aparelho com pouca memória ou poucos núcleos, desliga efeitos só decorativos.
const nav = navigator as Navigator & { deviceMemory?: number }
if ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4) document.documentElement.classList.add('lite')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
