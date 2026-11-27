import { iconArt, titleArt } from '../art/assets'
import { useEffect, useState, type ComponentType } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GameMeta, GameProps, GameResult } from '../types'
import { useProgress } from '../systems/progression/store'
import type { RewardSummary } from '../systems/progression/progression'
import { noteById } from '../data/notes'
import { ACHIEVEMENTS } from '../systems/achievements/achievements'
import { play } from '../systems/audio/audio'
import TopBar from './TopBar'
import { submitScore } from '../systems/ranking/ranking'
import Modal from './Modal'
import StarRating from './StarRating'

type Phase = 'intro' | 'play' | 'result'

/**
 * Moldura comum dos sete jogos: instruções → partida → resultado → recompensa salva → jogar de novo.
 * Cada jogo só precisa implementar a partida e chamar `onFinish`.
 */
export default function GameShell({ meta, Game }: { meta: GameMeta; Game: ComponentType<GameProps> }) {
  const navigate = useNavigate()
  const startGame = useProgress((s) => s.startGame)
  const finishGame = useProgress((s) => s.finishGame)
  const progress = useProgress((s) => s.save.games[meta.id])
  const [phase, setPhase] = useState<Phase>('intro')
  const [difficulty, setDifficulty] = useState(meta.difficulties?.[0]?.id ?? 'default')
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<GameResult | null>(null)
  const [rewards, setRewards] = useState<RewardSummary | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)

  useEffect(() => window.scrollTo(0, 0), [phase])

  const start = () => {
    play('tap')
    startGame(meta.id)
    setRun((r) => r + 1)
    setPhase('play')
  }

  const finish = (r: GameResult) => {
    const rw = finishGame(meta.id, r)
    // manda o melhor placar deste jogo para o Ranking da festa (se o jogador tiver nome)
    void submitScore(meta.id, useProgress.getState().save.games[meta.id]?.bestScore ?? r.score)
    setResult(r)
    setRewards(rw)
    setPhase('result')
    play(r.completed && r.stars > 0 ? 'win' : 'lose')
    if (rw.newNote || rw.newMedal || rw.newAchievements.length) setTimeout(() => play('reward'), 1200)
  }

  return (
    <section className="screen game" style={{ ['--game' as string]: meta.color }}>
      <TopBar
        back="/mapa"
        backLabel={phase === 'play' ? 'Sair' : 'Mapa'}
        onBack={phase === 'play' ? () => setConfirmExit(true) : undefined}
      />

      {phase === 'intro' && (
        <div className="panel intro">
          {titleArt(meta.id) ? (
            <h1 className="intro__banner"><img src={titleArt(meta.id)} alt={meta.name} draggable={false} /></h1>
          ) : (
            <>
              {iconArt(meta.id) ? (
                <img className="intro__img" src={iconArt(meta.id)} alt="" draggable={false} />
              ) : (
                <div className="intro__icon" aria-hidden="true">{meta.icon}</div>
              )}
              <h1 className="intro__title">{meta.name}</h1>
            </>
          )}
          <p className="intro__subtitle">{meta.subtitle}</p>
          <ol className="intro__steps">
            {meta.instructions.map((t) => <li key={t}>{t}</li>)}
          </ol>
          {meta.difficulties && (
            <div className="choices" role="radiogroup" aria-label="Dificuldade">
              {meta.difficulties.map((d) => (
                <button
                  key={d.id}
                  role="radio"
                  aria-checked={difficulty === d.id}
                  className={`choice ${difficulty === d.id ? 'choice--on' : ''}`}
                  onClick={() => { play('tap'); setDifficulty(d.id) }}
                >
                  <strong>{d.label}</strong>
                  {d.hint && <small>{d.hint}</small>}
                </button>
              ))}
            </div>
          )}
          <button className="btn btn--play" onClick={start}>{meta.id === 'mural' ? '💌 ABRIR O MURAL' : '▶ JOGAR'}</button>
          <p className="intro__reward">
            Recompensa: <span style={{ color: noteById(meta.note).color }}>{noteById(meta.note).symbol} {noteById(meta.note).name}</span>
            {progress && progress.bestStars > 0 && <> · Melhor: <StarRating stars={progress.bestStars} size="sm" /></>}
          </p>
        </div>
      )}

      {phase === 'play' && <Game key={run} difficulty={difficulty} onFinish={finish} />}

      {phase === 'result' && result && rewards && (
        <div className="panel result" aria-live="polite">
          <h1 className="result__title">{result.completed && result.stars > 0 ? 'Incrível!' : 'Quase lá!'}</h1>
          {result.message && <p className="result__message">{result.message}</p>}
          <StarRating stars={result.stars} animate size="lg" />
          <div className="result__score">{result.score} <small>pontos</small></div>
          {result.stats && (
            <dl className="result__stats">
              {result.stats.map((st) => (
                <div key={st.label}><dt>{st.label}</dt><dd>{st.value}</dd></div>
              ))}
            </dl>
          )}
          {result.records?.map((r) =>
            rewards.newRecords.includes(r.key) ? (
              <p key={r.key} className="result__record"><span className="badge">🏆 Novo recorde!</span> {r.label}: <strong>{r.display ?? r.value}</strong></p>
            ) : null,
          )}
          {!result.completed && <p className="muted">Cada tentativa te deixa mais forte. Vamos de novo? 💪</p>}

          <div className="rewards">
            {rewards.newNote && (
              <div className="reward" style={{ ['--c' as string]: noteById(rewards.newNote).color }}>
                <span className="reward__icon">{noteById(rewards.newNote).symbol}</span>
                <span>{noteById(rewards.newNote).name} recuperada!</span>
              </div>
            )}
            {rewards.newMedal && (
              <div className="reward" style={{ ['--c' as string]: '#FFD66B' }}>
                <span className="reward__icon">🏅</span>
                <span>{meta.medal}!</span>
              </div>
            )}
            {rewards.newAchievements.map((id) => {
              const a = ACHIEVEMENTS.find((x) => x.id === id)!
              return (
                <div key={id} className="reward" style={{ ['--c' as string]: '#54DFF0' }}>
                  <span className="reward__icon">{a.icon}</span>
                  <span>Conquista: {a.name}</span>
                </div>
              )
            })}
          </div>

          <div className="result__actions">
            <button className="btn btn--play" onClick={start}>↻ Jogar de novo</button>
            {meta.difficulties && <button className="btn btn--ghost" onClick={() => setPhase('intro')}>Mudar dificuldade</button>}
            <button className="btn btn--ghost" onClick={() => navigate('/mapa')}>🗺️ Mapa</button>
          </div>
        </div>
      )}

      {confirmExit && (
        <Modal small onClose={() => setConfirmExit(false)} glow={meta.color}>
          <h2>Sair da partida?</h2>
          <p>O progresso desta partida não será salvo.</p>
          <div className="result__actions">
            <button className="btn btn--play" onClick={() => setConfirmExit(false)} autoFocus>Continuar jogando</button>
            <button className="btn btn--ghost" onClick={() => { setConfirmExit(false); setPhase('intro') }}>Sair</button>
          </div>
        </Modal>
      )}
    </section>
  )
}
