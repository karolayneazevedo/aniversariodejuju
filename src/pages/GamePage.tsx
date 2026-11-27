import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import GameShell from '../components/GameShell'
import TopBar from '../components/TopBar'
import { gameBySlug } from '../data/games'
import type { GameId, GameProps } from '../types'

// Cada jogo é carregado só quando aberto (code-splitting: a primeira tela fica leve).
const REGISTRY: Partial<Record<GameId, LazyExoticComponent<ComponentType<GameProps>>>> = {
  academy: lazy(() => import('../games/academy/AcademyGame')),
  'magic-arena': lazy(() => import('../games/magic-arena/MagicArenaGame')),
  memory: lazy(() => import('../games/memory/MemoryGame')),
  'star-sequences': lazy(() => import('../games/star-sequences/StarSequencesGame')),
  detectives: lazy(() => import('../games/detectives/DetectivesGame')),
  'idol-creator': lazy(() => import('../games/idol-creator/IdolCreatorGame')),
  'dance-challenge': lazy(() => import('../games/dance-challenge/DanceChallengeGame')),
}

export default function GamePage() {
  const { slug = '' } = useParams()
  const meta = gameBySlug(slug)
  if (!meta) return <Navigate to="/mapa" replace />
  const Game = REGISTRY[meta.id]
  if (!Game) {
    return (
      <section className="screen game">
        <TopBar back="/mapa" backLabel="Mapa" />
        <div className="panel intro">
          <div className="intro__icon">{meta.icon}</div>
          <h1 className="intro__title">{meta.name}</h1>
          <p className="intro__subtitle">{meta.subtitle}</p>
          <p className="badge badge--soon">Em breve</p>
          <p className="muted">Este portal ainda está sendo construído. Volte logo! ✨</p>
        </div>
      </section>
    )
  }
  return (
    <Suspense fallback={<div className="loading">Abrindo o portal…</div>}>
      <GameShell key={meta.id} meta={meta} Game={Game} />
    </Suspense>
  )
}
