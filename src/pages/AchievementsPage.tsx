import { useState } from 'react'
import TopBar from '../components/TopBar'
import Modal from '../components/Modal'
import { NOTES } from '../data/notes'
import { GAMES } from '../data/games'
import { ACHIEVEMENTS } from '../systems/achievements/achievements'
import { useProgress } from '../systems/progression/store'

export default function AchievementsPage() {
  const save = useProgress((s) => s.save)
  const reset = useProgress((s) => s.resetProgress)
  const [confirming, setConfirming] = useState(false)

  return (
    <section className="screen hall">
      <TopBar back="/" backLabel="Início" />
      <h1 className="map__title">Salão das Conquistas</h1>

      <h2 className="hall__h">Notas mágicas · {save.notes.length}/7</h2>
      <div className="hall__grid">
        {NOTES.map((n) => {
          const got = save.notes.includes(n.id)
          return (
            <div key={n.id} className={`trophy ${got ? 'trophy--on' : ''}`} style={{ ['--c' as string]: n.color }}>
              <span className="trophy__icon">{n.symbol}</span>
              <span className="trophy__name">{n.name.replace('Nota da ', '')}</span>
            </div>
          )
        })}
      </div>

      <h2 className="hall__h">Medalhas · {save.medals.length}/7</h2>
      <div className="hall__grid">
        {GAMES.map((g) => {
          const got = save.medals.includes(g.id)
          return (
            <div key={g.id} className={`trophy ${got ? 'trophy--on' : ''}`} style={{ ['--c' as string]: g.color }}>
              <span className="trophy__icon">{got ? '🏅' : '🔒'}</span>
              <span className="trophy__name">{g.medal.replace('Medalha ', '')}</span>
              {!got && <small>2★ em {g.name}</small>}
            </div>
          )
        })}
      </div>

      <h2 className="hall__h">Conquistas especiais · {save.achievements.length}/{ACHIEVEMENTS.length}</h2>
      <div className="hall__grid">
        {ACHIEVEMENTS.map((a) => {
          const got = save.achievements.includes(a.id)
          return (
            <div key={a.id} className={`trophy ${got ? 'trophy--on' : ''}`} style={{ ['--c' as string]: '#54DFF0' }}>
              <span className="trophy__icon">{got ? a.icon : '🔒'}</span>
              <span className="trophy__name">{a.name}</span>
              <small>{a.description}</small>
            </div>
          )
        })}
      </div>

      <div className="hall__footer">
        <button className="btn btn--danger" onClick={() => setConfirming(true)}>Recomeçar progresso</button>
        <p className="muted small">O progresso fica salvo só neste aparelho e navegador.</p>
      </div>

      {confirming && (
        <Modal small onClose={() => setConfirming(false)} glow="#FF8A5C">
          <h2>Apagar tudo?</h2>
          <p>Notas, medalhas, estrelas e conquistas deste aparelho vão sumir. Não dá para desfazer.</p>
          <div className="result__actions">
            <button className="btn btn--ghost" onClick={() => setConfirming(false)}>Cancelar</button>
            <button className="btn btn--danger" onClick={() => { reset(); setConfirming(false) }}>Sim, recomeçar</button>
          </div>
        </Modal>
      )}
    </section>
  )
}
