import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Scenery from '../art/Scenery'
import HomePage from '../pages/HomePage'
import MapPage from '../pages/MapPage'
import CharactersPage from '../pages/CharactersPage'
import AchievementsPage from '../pages/AchievementsPage'
import GamePage from '../pages/GamePage'
import CertificatesPage from '../pages/CertificatesPage'
import NotFoundPage from '../pages/NotFoundPage'

export default function App() {
  return (
    // basename acompanha o BASE_PATH do build (GitHub Pages publica numa subpasta)
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <main className="app">
        <Scenery />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/mapa" element={<MapPage />} />
          <Route path="/personagens" element={<CharactersPage />} />
          <Route path="/conquistas" element={<AchievementsPage />} />
          <Route path="/jogos/:slug" element={<GamePage />} />
          <Route path="/certificados" element={<CertificatesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
