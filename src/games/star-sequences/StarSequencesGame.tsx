import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps, GameResult, RecordEntry } from '../../types'
import CharacterArt from '../../art/CharacterArt'
import { characterById } from '../../data/characters'
import { play, playPitch } from '../../systems/audio/audio'
import { useProgress } from '../../systems/progression/store'
import {
  LEVELS,
  SLOW_FACTOR,
  bestLength,
  canRestartRound,
  createGame,
  finishShowing,
  isOver,
  lengthForLevel,
  nextRound,
  restartRound,
  starsFor,
  tap,
  type LevelId,
  type ModeId,
  type SeqState,
} from './engine'
import { MODES, PADS, PadFace, padLabel } from './pads'
import './star-sequences.css'

const START_DELAY = 800
const SUCCESS_DELAY = 1200
const ERROR_DELAY = 1800
const FINISH_DELAY = 1000
const FLASH_MS = 260

interface Options { mode: ModeId; level: LevelId; slow: boolean }

// lembra a última escolha enquanto o site está aberto (o GameShell remonta o jogo a cada partida)
let lastOptions: Options = { mode: 'lights', level: 'easy', slow: false }

const guide = characterById('mira')

/** Desafio das Estrelas: escolha de modo/nível → partida. */
export default function StarSequencesGame({ difficulty, onFinish }: GameProps) {
  const initialLevel = (difficulty in LEVELS ? difficulty : lastOptions.level) as LevelId
  const [options, setOptions] = useState<Options>({ ...lastOptions, level: initialLevel })
  const [run, setRun] = useState(0)

  const start = () => {
    play('tap')
    lastOptions = options
    setRun((r) => r + 1)
  }

  if (run === 0) return <Setup options={options} onChange={setOptions} onStart={start} />
  return <Match key={run} options={options} onFinish={onFinish} onNewGame={() => setRun(0)} />
}

function Setup({ options, onChange, onStart }: { options: Options; onChange: (o: Options) => void; onStart: () => void }) {
  const records = useProgress((s) => s.save.games['star-sequences']?.records)
  const best = records?.['maior-sequencia'] ?? 0
  const set = (patch: Partial<Options>) => {
    play('tap')
    onChange({ ...options, ...patch })
  }

  return (
    <div className="panel seq-setup">
      {guide && <CharacterArt character={guide} crop="bust" size={96} title={guide.name} />}
      <p className="seq-lead">
        <strong>Palco das Estrelas</strong><br />
        A ECLIPSE quer roubar a Nota da Memória! Repita as luzes e mantenha o Véu de Luz brilhando.
      </p>

      <h2 className="seq-label" id="seq-mode">Modo</h2>
      <div className="seq-choices" role="radiogroup" aria-labelledby="seq-mode">
        {MODES.map((m) => (
          <button key={m.id} role="radio" aria-checked={options.mode === m.id}
            className={`seq-choice ${options.mode === m.id ? 'seq-choice--on' : ''}`} onClick={() => set({ mode: m.id })}>
            <span aria-hidden="true">{m.icon}</span> {m.label}
          </button>
        ))}
      </div>

      <h2 className="seq-label" id="seq-level">Nível</h2>
      <div className="seq-choices seq-choices--3" role="radiogroup" aria-labelledby="seq-level">
        {(Object.keys(LEVELS) as LevelId[]).map((id) => (
          <button key={id} role="radio" aria-checked={options.level === id}
            className={`seq-choice ${options.level === id ? 'seq-choice--on' : ''}`} onClick={() => set({ level: id })}>
            {LEVELS[id].label}
            <small>{'❤️'.repeat(LEVELS[id].attempts)}</small>
          </button>
        ))}
      </div>

      <button role="switch" aria-checked={options.slow}
        className={`seq-choice seq-slow ${options.slow ? 'seq-choice--on' : ''}`} onClick={() => set({ slow: !options.slow })}>
        🐢 Mais devagar: {options.slow ? 'SIM' : 'NÃO'}
      </button>

      {best > 0 && <p className="seq-record">🏆 Maior sequência: <strong>{best}</strong></p>}
      <button className="btn btn--play" onClick={onStart}>▶ Começar</button>
    </div>
  )
}

function buildResult(s: SeqState, o: Options): GameResult {
  const best = bestLength(s)
  const won = s.phase === 'won'
  const records: RecordEntry[] = []
  if (best > 0) {
    records.push({ key: 'maior-sequencia', value: best, label: 'Maior sequência' })
    records.push({ key: `niveis-${o.level}`, value: s.levelsCleared, label: `Mais níveis (${LEVELS[o.level].label})` })
  }
  return {
    score: s.score,
    stars: starsFor(s),
    completed: true,
    message: won
      ? 'Você salvou a Nota da Memória! O Véu de Luz brilha forte!'
      : best > 0 ? `Você repetiu ${best} estrelas seguidas! Treine e volte!` : 'Olhe bem as luzes e tente de novo!',
    stats: [
      { label: 'Níveis', value: `${s.levelsCleared}/${s.config.levels}` },
      { label: 'Maior sequência', value: best },
      { label: 'Erros', value: s.mistakes },
      { label: 'Perfeitos', value: s.perfectLevels },
    ],
    records,
  }
}

function Match({ options, onFinish, onNewGame }: { options: Options; onFinish: GameProps['onFinish']; onNewGame: () => void }) {
  const [state, setState] = useState(() => createGame(options.level))
  const [lit, setLit] = useState<number | null>(null)
  const [shownCount, setShownCount] = useState(0)
  const [flash, setFlash] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [showRun, setShowRun] = useState(0)
  const finished = useRef(false)
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const { sequence, config, level, phase } = state
  const goal = useMemo(() => sequence.slice(0, lengthForLevel(config, level)), [sequence, config, level])
  const factor = options.slow ? SLOW_FACTOR : 1
  const showMs = config.showMs * factor
  const gapMs = config.gapMs * factor

  useEffect(() => () => clearTimeout(flashTimer.current), [])

  // aba oculta → pausa (a demonstração recomeça ao continuar)
  useEffect(() => {
    const onVis = () => { if (document.hidden) setPaused(true) }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // demonstração da sequência
  useEffect(() => {
    if (phase !== 'showing' || paused) return
    const timers: ReturnType<typeof setTimeout>[] = []
    let t = START_DELAY
    goal.forEach((pad, i) => {
      timers.push(setTimeout(() => { setLit(pad); setShownCount(i + 1); playPitch(PADS[pad].semitone, Math.min(0.6, showMs / 1000)) }, t))
      t += showMs
      timers.push(setTimeout(() => setLit(null), t))
      t += gapMs
    })
    timers.push(setTimeout(() => setState(finishShowing), t))
    return () => {
      timers.forEach(clearTimeout)
      setLit(null)
      setShownCount(0)
    }
  }, [phase, paused, goal, showMs, gapMs, showRun])

  // feedback de acerto/erro e fim de partida
  useEffect(() => {
    if (paused) return
    if (phase === 'success' || phase === 'error') {
      const t = setTimeout(() => setState(nextRound), phase === 'success' ? SUCCESS_DELAY : ERROR_DELAY)
      return () => clearTimeout(t)
    }
    if ((phase === 'won' || phase === 'over') && !finished.current) {
      finished.current = true
      const t = setTimeout(() => onFinishRef.current(buildResult(state, options)), FINISH_DELAY)
      return () => { clearTimeout(t); finished.current = false }
    }
  }, [phase, paused, state, options])

  const onTap = (pad: number) => {
    if (paused) return
    const next = tap(state, pad)
    if (next === state) return
    playPitch(PADS[pad].semitone, 0.25)
    if (next.phase === 'error' || next.phase === 'over') play('miss')
    else if (next.phase === 'success') play('success')
    else if (next.phase === 'won') play('match')
    setFlash(pad)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS)
    setState(next)
  }

  const replayRound = useCallback(() => {
    play('tap')
    setPaused(false)
    setState(restartRound)
    setShowRun((n) => n + 1)
  }, [])

  const accepting = phase === 'input' && !paused
  const canReplay = canRestartRound(state)
  const expected = state.errorAt !== null ? goal[state.errorAt] : null
  const cols = config.pads === 6 ? 3 : 2

  let status: string
  if (phase === 'showing') status = shownCount > 0 ? `👀 Observe… ${shownCount}/${goal.length}` : '👀 Observe as estrelas!'
  else if (phase === 'input') status = '👆 Sua vez! Repita.'
  else if (phase === 'success') status = state.levelMistakes === 0 ? '🌟 Perfeito!' : '✨ Muito bem!'
  else if (phase === 'error') status = '💫 Ops! Veja a estrela certa e tente de novo!'
  else if (phase === 'won') status = '🎉 Você salvou a Nota da Memória!'
  else status = '💜 Boa tentativa!'

  return (
    <div className="seq" style={{ ['--seq-cols' as string]: cols }}>
      <div className="hud" role="status">
        <span title="Nível">⭐ Nível {level + 1}/{config.levels}</span>
        <span title="Tentativas" aria-label={`${state.livesLeft} tentativas`}>
          {'💖'.repeat(Math.max(0, state.livesLeft))}{'🤍'.repeat(config.attempts - Math.max(0, state.livesLeft))}
        </span>
        <span title="Pontos">✦ {state.score}</span>
      </div>
      <div className="hud hud--actions">
        <button className="btn btn--small" onClick={() => { play('tap'); setPaused(true) }} disabled={isOver(state)}>⏸ Pausar</button>
        <button className="btn btn--small" onClick={replayRound} disabled={!canReplay}>↻ Ver de novo</button>
      </div>

      <p className={`seq-status seq-status--${phase}`} aria-live="polite">{status}</p>

      <ol className="seq-progress" aria-label={`Progresso: ${state.input.length} de ${goal.length}`}>
        {goal.map((_, i) => {
          const cls = state.errorAt === i ? 'seq-dot--bad' : i < state.input.length ? 'seq-dot--ok' : phase === 'showing' && i < shownCount ? 'seq-dot--seen' : ''
          return <li key={i} className={`seq-dot ${cls}`} aria-hidden="true" />
        })}
      </ol>

      <div className={`seq-stage ${accepting ? '' : 'seq-stage--locked'}`} aria-label="Cristais do Palco das Estrelas">
        {PADS.slice(0, config.pads).map((p, i) => {
          const on = lit === i || flash === i
          const hint = (phase === 'error' || phase === 'over') && expected === i
          return (
            <button
              key={i}
              className={`seq-pad ${on ? 'seq-pad--lit' : ''} ${hint ? 'seq-pad--hint' : ''}`}
              style={{ ['--pad' as string]: p.color }}
              onClick={() => onTap(i)}
              aria-label={padLabel(options.mode, i)}
              aria-disabled={!accepting}
              aria-pressed={on}
            >
              <span className="seq-pad__face"><PadFace mode={options.mode} index={i} /></span>
              {hint && <span className="seq-pad__tag" aria-hidden="true">👉 Era esta</span>}
            </button>
          )
        })}
      </div>

      {paused && (
        <div className="pause" role="dialog" aria-modal="true" aria-label="Jogo pausado">
          <div className="panel pause__panel">
            <h2>⏸ Pausado</h2>
            <button className="btn btn--play" onClick={() => { play('tap'); setPaused(false) }} autoFocus>▶ Continuar</button>
            {canReplay && <button className="btn btn--ghost" onClick={replayRound}>↻ Ver a rodada de novo</button>}
            <button className="btn btn--ghost" onClick={() => { play('tap'); onNewGame() }}>⚙️ Trocar modo ou nível</button>
          </div>
        </div>
      )}
    </div>
  )
}
