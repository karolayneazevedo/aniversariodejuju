import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameProps } from '../../types'
import Character from '../../art/Character'
import MagicSymbol, { SYMBOLS, type SymbolId } from '../../art/Symbol'
import { CHARACTERS, characterById } from '../../data/characters'
import { cardArt } from '../../art/assets'
import { play } from '../../systems/audio/audio'
import { createGame, flip, hideOpen, isComplete, isResolving, scoreFor, starsFor } from './engine'

// Pares possíveis: 9 personagens + 10 símbolos mágicos (todos vetoriais, substituíveis pela arte final).
const PAIR_IDS = [...CHARACTERS.map((c) => c.id), ...(Object.keys(SYMBOLS) as SymbolId[])]
const COLUMNS: Record<number, number> = { 6: 3, 8: 4, 12: 4, 15: 5 }
const MISMATCH_DELAY = 850
const BACK = cardArt('back')

const labelOf = (pairId: string) => characterById(pairId)?.name ?? SYMBOLS[pairId as SymbolId]?.label ?? pairId

function Face({ pairId }: { pairId: string }) {
  const art = cardArt(pairId)
  if (art) return <img className="mcard__img" src={art} alt="" draggable={false} />
  const ch = characterById(pairId)
  if (ch) return <Character look={ch.look} crop="bust" aura={false} size={100} title={ch.name} />
  return <MagicSymbol id={pairId as SymbolId} size={100} />
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Decisão documentada: o cronômetro pausa quando a aba fica oculta ou no botão Pausar;
 * o estado das cartas nunca é perdido.
 */
export default function MemoryGame({ difficulty, onFinish }: GameProps) {
  const pairs = Number(difficulty) || 6
  const [state, setState] = useState(() => createGame(pairs, PAIR_IDS))
  const [seconds, setSeconds] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const finished = useRef(false)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const done = isComplete(state)

  useEffect(() => {
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    if (paused || hidden || done) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [paused, hidden, done])

  // par errado: mostra por um instante e vira de volta
  useEffect(() => {
    if (!isResolving(state)) return
    play('miss')
    const t = setTimeout(() => setState(hideOpen), MISMATCH_DELAY)
    return () => clearTimeout(t)
  }, [state])

  // vitória dispara uma única vez
  useEffect(() => {
    if (!done || finished.current) return
    finished.current = true
    const stars = starsFor(pairs, state.attempts)
    const score = scoreFor(pairs, state.attempts, state.misses, seconds)
    setTimeout(() => {
      onFinishRef.current({
        score,
        stars,
        completed: true,
        message: `Você encontrou os ${pairs} pares!`,
        stats: [
          { label: 'Tentativas', value: state.attempts },
          { label: 'Erros', value: state.misses },
          { label: 'Tempo', value: fmt(seconds) },
        ],
        records: [
          { key: `tentativas-${pairs}`, value: state.attempts, lowerIsBetter: true, label: `Menos tentativas (${pairs} pares)` },
          { key: `tempo-${pairs}`, value: seconds, lowerIsBetter: true, label: `Menor tempo (${pairs} pares)`, display: fmt(seconds) },
        ],
      })
    }, 700)
  }, [done, pairs, state.attempts, state.misses, seconds])

  const restart = useCallback(() => {
    play('tap')
    finished.current = false
    setState(createGame(pairs, PAIR_IDS))
    setSeconds(0)
    setPaused(false)
  }, [pairs])

  const onTap = (i: number) => {
    if (paused) return
    const next = flip(state, i)
    if (next === state) return
    play(next.matches > state.matches ? 'match' : 'flip')
    setState(next)
  }

  const cols = COLUMNS[pairs] ?? 4

  return (
    <div className="memory">
      <div className="hud" role="status">
        <span title="Pares encontrados">💠 {state.matches}/{pairs}</span>
        <span title="Tentativas">👆 {state.attempts}</span>
        <span title="Tempo">⏱️ {fmt(seconds)}</span>
      </div>
      <div className="hud hud--actions">
        <button className="btn btn--small" onClick={() => setPaused(true)} disabled={done}>⏸ Pausar</button>
        <button className="btn btn--small" onClick={restart}>↻ Reiniciar</button>
      </div>

      <div className="mgrid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, maxWidth: cols * 112 }} aria-label="Cartas">
        {state.cards.map((c, i) => {
          const up = c.matched || state.open.includes(i)
          return (
            <button
              key={c.id}
              className={`mcard ${up ? 'mcard--up' : ''} ${c.matched ? 'mcard--matched' : ''}`}
              onClick={() => onTap(i)}
              aria-label={up ? labelOf(c.pairId) : `Carta ${i + 1}, virada para baixo`}
              aria-disabled={c.matched || isResolving(state)}
            >
              <span className="mcard__inner">
                <span className="mcard__back" aria-hidden="true">{BACK ? <img className="mcard__img" src={BACK} alt="" draggable={false} /> : '✦'}</span>
                <span className="mcard__front" aria-hidden={!up}>{up && <Face pairId={c.pairId} />}</span>
              </span>
            </button>
          )
        })}
      </div>

      {paused && (
        <div className="pause" role="dialog" aria-modal="true" aria-label="Jogo pausado">
          <div className="panel pause__panel">
            <h2>⏸ Pausado</h2>
            <button className="btn btn--play" onClick={() => setPaused(false)} autoFocus>▶ Continuar</button>
            <button className="btn btn--ghost" onClick={restart}>↻ Reiniciar</button>
          </div>
        </div>
      )}
    </div>
  )
}
