import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameProps } from '../../types'
import CharacterArt from '../../art/CharacterArt'
import { CHARACTERS, characterById } from '../../data/characters'
import { play, playPitch } from '../../systems/audio/audio'
import {
  MODES, MODE_LIST, MOVES, createGame, currentSequence, expectedMove, isTimed, isWon, moveById, resultFor,
  showStepMs, startInput, tap, timeout, totalRounds, windowMs, advance,
  type DanceState, type ModeId, type MoveId,
} from './engine'
import './dance-challenge.css'

const PREP_MS = 900
const CLEAR_MS = 1000
const RETRY_MS = 1600
const FINISH_MS = 1100

interface Pose { move: MoveId; n: number }
interface Flash { move: MoveId; ok: boolean; n: number }

/**
 * Dance Challenge · Superstar (regra 05_DANCE_CHALLENGE.md).
 * Decisões: sem câmera/sensores; a demonstração bloqueia os toques; pausar (ou trocar de aba)
 * congela tudo e, ao continuar, a janela do passo atual recomeça inteira (mais gentil para crianças).
 */
export default function DanceChallengeGame({ onFinish }: GameProps) {
  const [mode, setMode] = useState<ModeId>('aprender')
  const [dancerId, setDancerId] = useState('zoey')
  const [slow, setSlow] = useState(false)
  const [game, setGame] = useState<DanceState | null>(null)
  const [showIdx, setShowIdx] = useState(-1)
  const [pose, setPose] = useState<Pose | null>(null)
  const [flash, setFlash] = useState<Flash | null>(null)
  const [remaining, setRemaining] = useState(1)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)

  const stepStart = useRef(0)
  const counter = useRef(0)
  const finished = useRef(false)
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const halted = paused || hidden
  const dancer = characterById(dancerId) ?? CHARACTERS[1]

  const strike = (move: MoveId) => setPose({ move, n: ++counter.current })

  // limpeza final (o fim da partida usa um timer guardado em ref)
  useEffect(() => () => { if (finishTimer.current) clearTimeout(finishTimer.current) }, [])

  useEffect(() => {
    const onVis = () => {
      setHidden(document.hidden)
      if (document.hidden) setPaused(true)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // demonstração: um passo por batida; toques ficam bloqueados
  useEffect(() => {
    if (!game || game.phase !== 'show' || halted) return
    const seq = currentSequence(game)
    const t = setTimeout(() => {
      const next = showIdx + 1
      if (next >= seq.length) {
        setGame((g) => g && startInput(g))
        return
      }
      const m = seq[next]
      playPitch(moveById(m).semitone, 0.25)
      strike(m)
      setShowIdx(next)
    }, showIdx < 0 ? PREP_MS : showStepMs(game.mode, game.round, game.slow))
    return () => clearTimeout(t)
  }, [game, showIdx, halted])

  // vez da criança: janela de tempo por passo (só Desafio e Superstar)
  useEffect(() => {
    if (!game || game.phase !== 'input' || halted) return
    stepStart.current = performance.now()
    const w = windowMs(game.mode, game.round, game.slow)
    if (w === null) return
    setRemaining(1)
    const iv = setInterval(() => setRemaining(Math.max(0, 1 - (performance.now() - stepStart.current) / w)), 100)
    const t = setTimeout(() => {
      play('miss')
      setGame((g) => g && timeout(g))
    }, w)
    return () => { clearInterval(iv); clearTimeout(t) }
  }, [game, halted])

  // feedback de rodada → próxima rodada / repetir
  const phase = game?.phase
  const taps = game?.taps
  useEffect(() => {
    if (phase !== 'roundClear' && phase !== 'retry') return
    if (phase === 'roundClear') play('success')
    const t = setTimeout(() => {
      setGame((g) => g && advance(g))
      setShowIdx(-1)
    }, phase === 'roundClear' ? CLEAR_MS : RETRY_MS)
    return () => clearTimeout(t)
  }, [phase, taps])

  // fim da partida: onFinish uma única vez
  useEffect(() => {
    if (!game || game.phase !== 'over' || finished.current) return
    finished.current = true
    if (!isWon(game)) play('lose')
    const result = resultFor(game)
    finishTimer.current = setTimeout(() => onFinishRef.current(result), FINISH_MS)
  }, [game])

  const begin = useCallback((m: ModeId, isSlow: boolean) => {
    play('tap')
    if (finishTimer.current) clearTimeout(finishTimer.current)
    finished.current = false
    setGame(createGame(m, Math.random, isSlow))
    setShowIdx(-1)
    setPose(null)
    setFlash(null)
    setRemaining(1)
    setPaused(false)
  }, [])

  const onTap = (move: MoveId) => {
    if (!game || halted || game.phase !== 'input') return
    const next = tap(game, move, performance.now() - stepStart.current)
    if (next === game) return
    setGame(next)
    const ok = next.last?.judgement === 'perfect' || next.last?.judgement === 'good'
    setFlash({ move, ok, n: ++counter.current })
    if (ok) {
      playPitch(moveById(move).semitone, 0.2)
      strike(move)
    } else {
      play('miss')
    }
  }

  // teclado: setas, espaço (pular), G, P, E ou 1–8
  const onTapRef = useRef(onTap)
  onTapRef.current = onTap
  const playing = game !== null && game.phase !== 'over'
  useEffect(() => {
    if (!playing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === ' ' && tag === 'BUTTON') return // espaço num botão focado já é um clique
      const byNum = Number(e.key)
      const move = MOVES.find((m) => m.key === e.key || m.key === e.key.toLowerCase()) ?? (byNum >= 1 && byNum <= 8 ? MOVES[byNum - 1] : undefined)
      if (!move) return
      e.preventDefault()
      onTapRef.current(move.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing])

  /* ───────── Tela de escolha ───────── */
  if (!game) {
    return (
      <div className="dance">
        <div className="panel dance-setup">
          <h2 className="dance-title">🎤 Palco Superstar</h2>
          <p className="dance-sub">Escolha o modo</p>
          <div className="choices dance-modes" role="radiogroup" aria-label="Modo">
            {MODE_LIST.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                className={`choice ${mode === m.id ? 'choice--on' : ''}`}
                onClick={() => { play('tap'); setMode(m.id) }}
              >
                <strong>{m.icon} {m.label}</strong>
                <small>{m.hint}</small>
              </button>
            ))}
          </div>

          <p className="dance-sub">Quem vai dançar?</p>
          <div className="dance-cast" role="radiogroup" aria-label="Dançarina ou dançarino">
            {CHARACTERS.map((c) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={dancerId === c.id}
                aria-label={c.name}
                className={`dance-castbtn ${dancerId === c.id ? 'dance-castbtn--on' : ''}`}
                onClick={() => { play('tap'); setDancerId(c.id) }}
              >
                <CharacterArt character={c} crop="bust" aura={false} size={40} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          <button
            className={`choice dance-slow ${slow ? 'choice--on' : ''}`}
            aria-pressed={slow}
            onClick={() => { play('tap'); setSlow((s) => !s) }}
          >
            <strong>🐢 Mais devagar: {slow ? 'Sim' : 'Não'}</strong>
          </button>

          <button className="btn btn--play" onClick={() => begin(mode, slow)}>▶ Começar</button>
        </div>
      </div>
    )
  }

  /* ───────── Partida ───────── */
  const cfg = MODES[game.mode]
  const seq = currentSequence(game)
  const expected = expectedMove(game)
  const canTap = game.phase === 'input' && !halted
  const timed = isTimed(game)
  const last = game.last

  let feedback: string
  let tone = ''
  if (game.phase === 'show') {
    feedback = showIdx < 0 ? '👀 Prepare-se… veja os passos!' : `👀 ${moveById(seq[showIdx]).icon} ${moveById(seq[showIdx]).label}`
  } else if (game.phase === 'input') {
    if (last?.judgement === 'miss' && game.mode === 'aprender') {
      feedback = `Quase! Toque em ${moveById(last.expected).icon} ${moveById(last.expected).label}`
      tone = 'bad'
    } else if (last?.judgement === 'perfect') { feedback = 'Perfeito! ✨'; tone = 'ok' }
    else if (last?.judgement === 'good') { feedback = 'Bom! 👍'; tone = 'ok' }
    else feedback = `🫵 Sua vez! Passo ${game.step + 1} de ${seq.length}`
  } else if (game.phase === 'roundClear') {
    feedback = 'Rodada completa! 🎉'; tone = 'ok'
  } else if (game.phase === 'retry') {
    const exp = last ? moveById(last.expected) : null
    feedback = last?.judgement === 'late'
      ? `⏰ Atrasou! Era ${exp?.icon} ${exp?.label}. Veja de novo!`
      : `Ops! Era ${exp?.icon} ${exp?.label}. Veja de novo!`
    tone = 'bad'
  } else {
    feedback = isWon(game) ? 'Show completo! 🌟' : 'Fim do show! Você foi demais! 💪'
    tone = isWon(game) ? 'ok' : ''
  }

  const poseMove = pose ? moveById(pose.move) : null

  return (
    <div className="dance">
      <div className="hud" role="status">
        <span title="Rodada">🎵 {Math.min(game.round + 1, totalRounds(game))}/{totalRounds(game)}</span>
        <span title="Pontos">✨ {game.score}</span>
        <span title="Combo" className={game.combo >= 3 ? 'dance-hot' : ''}>🔥 x{game.combo}</span>
        {game.lives !== null && (
          <span aria-label={`Vidas: ${game.lives} de ${cfg.lives}`}>
            {Array.from({ length: cfg.lives ?? 0 }, (_, i) => (i < game.lives! ? '❤️' : '🤍')).join('')}
          </span>
        )}
      </div>
      <div className="hud hud--actions">
        <button className="btn btn--small" onClick={() => setPaused(true)} disabled={game.phase === 'over'}>⏸ Pausar</button>
        <button className="btn btn--small" onClick={() => begin(game.mode, game.slow)}>↻ Reiniciar</button>
      </div>

      <div className={`dance-stage ${game.phase === 'show' ? 'dance-stage--show' : ''} ${canTap ? 'dance-stage--go' : ''}`}>
        <span className="dance-stage__name">{cfg.icon} {cfg.label}{game.slow ? ' · 🐢' : ''}</span>
        <div className="dance-dancer">
          <span key={pose?.n ?? 0} className={`dance-body ${pose ? `dance-pose--${pose.move}` : ''}`}>
            <CharacterArt character={dancer} crop="full" size={104} title={`${dancer.name} dançando`} />
          </span>
        </div>
        <p className="dance-poselabel" aria-hidden="true">{poseMove ? `${poseMove.icon} ${poseMove.label}` : ' '}</p>
      </div>

      <ol className="dance-strip" aria-label="Sequência de passos">
        {seq.map((m, i) => {
          const mv = moveById(m)
          let st = 'next'
          if (game.phase === 'show') st = i < showIdx ? 'seen' : i === showIdx ? 'now' : 'next'
          else if (game.phase === 'input') st = i < game.step ? 'ok' : i === game.step ? 'now' : 'next'
          else if (game.phase === 'retry') st = i < game.step ? 'ok' : i === game.step ? 'bad' : 'next'
          else st = 'ok'
          return (
            <li key={i} className={`dance-chip dance-chip--${st}`} style={{ ['--c' as string]: mv.color }} aria-label={`${i + 1}: ${mv.label}${st === 'ok' ? ' (feito)' : st === 'now' ? ' (agora)' : ''}`}>
              <span aria-hidden="true">{mv.icon}</span>
              {st === 'ok' && <b className="dance-chip__mark" aria-hidden="true">✓</b>}
              {st === 'bad' && <b className="dance-chip__mark dance-chip__mark--bad" aria-hidden="true">✗</b>}
            </li>
          )
        })}
      </ol>

      <p className={`dance-feedback ${tone ? `dance-feedback--${tone}` : ''}`} aria-live="polite">{feedback}</p>

      <div className="dance-timer" aria-hidden="true">
        {timed && game.phase === 'input' && (
          <span className={`dance-timer__bar ${remaining < 0.3 ? 'dance-timer__bar--low' : ''}`} style={{ width: `${remaining * 100}%` }} />
        )}
      </div>

      <div className={`dance-pad ${canTap ? '' : 'dance-pad--locked'}`} role="group" aria-label="Passos de dança">
        {MOVES.map((m, i) => {
          const fl = flash && flash.move === m.id ? flash : null
          const hint = canTap && game.mode === 'aprender' && expected === m.id
          return (
            <button
              key={m.id}
              className={`dance-key ${fl ? (fl.ok ? 'dance-key--ok' : 'dance-key--bad') : ''} ${hint ? 'dance-key--hint' : ''}`}
              style={{ ['--c' as string]: m.color }}
              aria-label={m.label}
              aria-disabled={!canTap}
              aria-keyshortcuts={m.key === ' ' ? 'Space' : m.key.length === 1 ? m.key.toUpperCase() : m.key}
              onClick={() => onTap(m.id)}
            >
              <span key={fl?.n ?? 0} className="dance-key__icon" aria-hidden="true">{m.icon}</span>
              <span className="dance-key__label" aria-hidden="true">{m.short}</span>
              <span className="dance-key__num" aria-hidden="true">{i + 1}</span>
            </button>
          )
        })}
      </div>

      {paused && (
        <div className="pause" role="dialog" aria-modal="true" aria-label="Jogo pausado">
          <div className="panel pause__panel">
            <h2>⏸ Pausado</h2>
            <button className="btn btn--play" onClick={() => setPaused(false)} autoFocus>▶ Continuar</button>
            <button
              className={`choice dance-slow ${game.slow ? 'choice--on' : ''}`}
              aria-pressed={game.slow}
              onClick={() => { play('tap'); setSlow(!game.slow); setGame({ ...game, slow: !game.slow }) }}
            >
              <strong>🐢 Mais devagar: {game.slow ? 'Sim' : 'Não'}</strong>
            </button>
            <button className="btn btn--ghost" onClick={() => begin(game.mode, game.slow)}>↻ Reiniciar</button>
            <button className="btn btn--ghost" onClick={() => { play('tap'); setPaused(false); setGame(null) }}>🎛️ Trocar modo</button>
          </div>
        </div>
      )}
    </div>
  )
}
