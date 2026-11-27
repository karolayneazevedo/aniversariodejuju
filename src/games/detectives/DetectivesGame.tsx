import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../../types'
import { play } from '../../systems/audio/audio'
import { ANSWERS, CATEGORY_LABEL, RIDDLES, type Riddle } from './riddles'
import {
  DETECTIVE_CONFIG, MODES, answer, canReveal, casePoints, modeById, pickRound, revealClue, startCase, starsFor, toResult, totalScore, updateRecent,
  type CaseResult, type CaseState, type ModeId,
} from './engine'
import ClueArt from './ClueArt'
import './detectives.css'

const RECENT_KEY = 'kpop-universe:detectives-recent'
const SOLVED_KEY = 'kpop-universe:detectives-solved'

function readList(key: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
function writeList(key: string, list: string[]) {
  try { localStorage.setItem(key, JSON.stringify(list)) } catch { /* armazenamento indisponível: segue sem salvar */ }
}

const labelOf = (id: string) => ANSWERS[id]?.label ?? id

/** Escolha de nível dentro do jogo (o meta não tem dificuldades). */
function ModePicker({ onStart }: { onStart: (m: ModeId) => void }) {
  const [mode, setMode] = useState<ModeId>('facil')
  return (
    <div className="panel det-start">
      <div className="det-start__icon" aria-hidden="true">🕵️</div>
      <h2 className="det-start__title">Agência de Detetives</h2>
      <p className="det-start__text">Escolha o nível do caso:</p>
      <div className="choices" role="radiogroup" aria-label="Nível">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="radio"
            aria-checked={mode === m.id}
            className={`choice det-mode ${mode === m.id ? 'choice--on' : ''}`}
            onClick={() => { play('tap'); setMode(m.id) }}
          >
            <strong>{m.label}</strong>
            <small>{m.hint}</small>
          </button>
        ))}
      </div>
      <button className="btn btn--play" onClick={() => { play('tap'); onStart(mode) }}>🔍 Investigar</button>
    </div>
  )
}

export default function DetectivesGame({ onFinish }: GameProps) {
  const [mode, setMode] = useState<ModeId | null>(null)
  const [round, setRound] = useState<Riddle[]>([])
  const [index, setIndex] = useState(0)
  const [cs, setCs] = useState<CaseState | null>(null)
  const [results, setResults] = useState<CaseResult[]>([])
  const [shake, setShake] = useState('')
  const finished = useRef(false)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish
  const nextRef = useRef<HTMLButtonElement>(null)
  const clueEnd = useRef<HTMLLIElement>(null)

  const begin = (m: ModeId) => {
    const picked = pickRound(RIDDLES, modeById(m).plan, readList(RECENT_KEY))
    writeList(RECENT_KEY, updateRecent(readList(RECENT_KEY), picked.map((r) => r.id)))
    setMode(m)
    setRound(picked)
    setIndex(0)
    setResults([])
    setCs(startCase(picked[0]))
  }

  const over = cs !== null && cs.status !== 'playing'

  // depois da resposta, o foco vai para "Próximo caso"
  useEffect(() => {
    if (over) nextRef.current?.focus()
  }, [over])

  // pista nova aparece à vista no celular
  useEffect(() => {
    clueEnd.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [cs?.shown])

  if (!mode || !cs) return <ModePicker onStart={begin} />

  const { riddle } = cs
  const last = index === round.length - 1
  const score = totalScore(results) + (over ? casePoints(cs) : 0)

  const reveal = () => {
    const next = revealClue(cs)
    if (next === cs) return
    play('flip')
    setCs(next)
  }

  const choose = (id: string) => {
    const next = answer(cs, id)
    if (next === cs) return
    if (next.status === 'solved') play('success')
    else play('miss')
    if (next.status === 'playing') {
      setShake(id)
      setTimeout(() => setShake(''), 450)
    }
    if (next.status !== 'playing') setResults((r) => [...r, toResult(next)])
    setCs(next)
  }

  const advance = () => {
    play('tap')
    if (!last) {
      setIndex(index + 1)
      setCs(startCase(round[index + 1]))
      return
    }
    if (finished.current) return
    finished.current = true
    const all = results
    const solvedIds = all.filter((r) => r.solved).map((r) => r.id)
    const book = Array.from(new Set([...readList(SOLVED_KEY), ...solvedIds]))
    writeList(SOLVED_KEY, book)
    const solved = solvedIds.length
    const clues = all.reduce((s, r) => s + r.clues, 0)
    const total = totalScore(all)
    const m = modeById(mode)
    onFinishRef.current({
      score: total,
      stars: starsFor(all),
      completed: true,
      message: solved === all.length ? 'Todos os casos resolvidos. Que detetive!' : `Você resolveu ${solved} de ${all.length} casos!`,
      stats: [
        { label: 'Casos resolvidos', value: `${solved}/${all.length}` },
        { label: 'Pistas usadas', value: clues },
        { label: 'Caderno', value: `${book.length}/${RIDDLES.length}` },
      ],
      records: [{ key: `pontos-${m.id}`, value: total, label: `Mais pontos (${m.label})` }],
    })
  }

  const penalty = DETECTIVE_CONFIG.cluePenalty

  return (
    <div className="det">
      <div className="hud" role="status">
        <span title="Caso">🗂️ {index + 1}/{round.length}</span>
        <span title="Pontos">⭐ {score}</span>
        <span title="Pistas">🔍 {cs.shown}/{riddle.clues.length}</span>
      </div>

      <section className="det-board" aria-label={`Caso ${index + 1}`}>
        <header className="det-board__head">
          <span className="det-board__case">Caso {index + 1}</span>
          <span className="badge">{CATEGORY_LABEL[riddle.category]}</span>
        </header>
        <h2 className="det-board__q">Quem sou eu?</h2>
        <ol className="det-clues" aria-live="polite">
          {riddle.clues.map((c, i) =>
            i < cs.shown ? (
              <li key={i} ref={i === cs.shown - 1 ? clueEnd : undefined} className="det-clue">
                <span className="det-clue__n" aria-hidden="true">{i + 1}</span>
                <span>{c}</span>
              </li>
            ) : (
              <li key={i} className="det-clue det-clue--hidden" aria-label="Pista escondida">
                <span className="det-clue__n" aria-hidden="true">?</span>
                <span aria-hidden="true">· · ·</span>
              </li>
            ),
          )}
        </ol>
        {!over && (
          <button className="btn btn--small det-reveal" onClick={reveal} disabled={!canReveal(cs)}>
            {canReveal(cs) ? `🔍 Revelar pista (−${penalty})` : 'Sem mais pistas'}
          </button>
        )}
      </section>

      {cs.wrong.length > 0 && !over && (
        <p className="det-hint" role="alert">Ainda não! Veja a nova pista.</p>
      )}

      <div className={`det-options det-options--${cs.options.length}`} role="group" aria-label="Respostas">
        {cs.options.map((id) => {
          const isWrong = cs.wrong.includes(id)
          const isAnswer = over && id === riddle.answer
          return (
            <button
              key={id}
              className={`det-opt ${isWrong ? 'det-opt--wrong' : ''} ${isAnswer ? 'det-opt--right' : ''} ${shake === id ? 'det-opt--shake' : ''}`}
              onClick={() => choose(id)}
              disabled={over || isWrong}
              aria-label={isWrong ? `${labelOf(id)} (não é)` : labelOf(id)}
            >
              <span className="det-opt__art"><ClueArt id={id} size={72} /></span>
              <span className="det-opt__label">{labelOf(id)}</span>
              {isWrong && <span className="det-opt__x" aria-hidden="true">✕</span>}
            </button>
          )
        })}
      </div>

      {over && (
        <div className={`panel det-feedback ${cs.status === 'solved' ? 'det-feedback--ok' : 'det-feedback--miss'}`} aria-live="polite">
          <div className="det-feedback__art"><ClueArt id={riddle.answer} size={88} /></div>
          <h3 className="det-feedback__title">
            {cs.status === 'solved' ? `Isso! É ${labelOf(riddle.answer)}!` : `Era ${labelOf(riddle.answer)}!`}
          </h3>
          <p className="det-feedback__why">{riddle.why}</p>
          {cs.status === 'solved'
            ? <p className="det-feedback__pts">+{casePoints(cs)} pontos</p>
            : <p className="det-feedback__pts det-feedback__pts--soft">Na próxima você pega! 💪</p>}
          <button ref={nextRef} className="btn btn--play" onClick={advance}>
            {last ? '🏁 Ver resultado' : 'Próximo caso ▶'}
          </button>
        </div>
      )}
    </div>
  )
}
