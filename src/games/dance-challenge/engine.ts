import type { GameResult, Stars } from '../../types'
import { shuffle, type Rng } from '../../utils/random'

/* ═════════ Comandos ═════════ */

export type MoveId = 'up' | 'down' | 'left' | 'right' | 'jump' | 'spin' | 'clap' | 'star'

export interface MoveData {
  id: MoveId
  label: string
  short: string
  icon: string
  color: string
  /** nota tocada quando o passo aparece/é acertado (semitons a partir de C5) */
  semitone: number
  /** atalho de teclado (event.key) */
  key: string
}

export const MOVES: MoveData[] = [
  { id: 'up', label: 'Cima', short: 'Cima', icon: '⬆️', color: '#F45BB5', semitone: 0, key: 'ArrowUp' },
  { id: 'down', label: 'Baixo', short: 'Baixo', icon: '⬇️', color: '#7138C8', semitone: 2, key: 'ArrowDown' },
  { id: 'left', label: 'Esquerda', short: 'Esq.', icon: '⬅️', color: '#54DFF0', semitone: 4, key: 'ArrowLeft' },
  { id: 'right', label: 'Direita', short: 'Dir.', icon: '➡️', color: '#4A7DFF', semitone: 5, key: 'ArrowRight' },
  { id: 'jump', label: 'Pular', short: 'Pular', icon: '🦘', color: '#FF8A5C', semitone: 7, key: ' ' },
  { id: 'spin', label: 'Girar', short: 'Girar', icon: '🌀', color: '#BDA7FF', semitone: 9, key: 'g' },
  { id: 'clap', label: 'Palmas', short: 'Palmas', icon: '👏', color: '#FFD66B', semitone: 11, key: 'p' },
  { id: 'star', label: 'Pose de estrela', short: 'Estrela', icon: '⭐', color: '#FF5FD2', semitone: 12, key: 'e' },
]

export const MOVE_IDS = MOVES.map((m) => m.id)
export const moveById = (id: MoveId) => MOVES.find((m) => m.id === id)!

/* ═════════ Modos ═════════ */

export type ModeId = 'aprender' | 'treinar' | 'desafio' | 'superstar'

interface Ramp { start: number; step: number; min: number }

export interface ModeConfig {
  id: ModeId
  label: string
  hint: string
  icon: string
  /** tamanho da sequência em cada rodada (nunca sobe mais de 1 por rodada) */
  lengths: number[]
  /** ms entre passos na demonstração */
  show: Ramp
  /** janela para tocar cada passo (null = sem pressa) */
  window: Ramp | null
  /** vidas (null = sem limite: erros só repetem a rodada) */
  lives: number | null
  maxStars: Stars
  multiplier: number
}

export const MODES: Record<ModeId, ModeConfig> = {
  aprender: {
    id: 'aprender', label: 'Aprender', hint: '1 passo por vez', icon: '🎓',
    lengths: [1, 1, 1, 1, 1, 1, 1, 1],
    show: { start: 1300, step: 0, min: 1300 }, window: null, lives: null, maxStars: 2, multiplier: 1,
  },
  treinar: {
    id: 'treinar', label: 'Treinar', hint: 'Devagar, sem pressa', icon: '🐢',
    lengths: [2, 2, 3, 3, 4, 4],
    show: { start: 1200, step: 30, min: 1050 }, window: null, lives: null, maxStars: 2, multiplier: 1,
  },
  desafio: {
    id: 'desafio', label: 'Desafio', hint: 'Com tempo · 3 vidas', icon: '⏱️',
    lengths: [3, 3, 4, 4, 5, 5, 6],
    show: { start: 950, step: 35, min: 750 }, window: { start: 3600, step: 150, min: 2600 }, lives: 3, maxStars: 3, multiplier: 1.5,
  },
  superstar: {
    id: 'superstar', label: 'Superstar', hint: 'Longa · combos', icon: '🌟',
    lengths: [4, 5, 5, 6, 6, 7, 7, 8],
    show: { start: 850, step: 35, min: 620 }, window: { start: 3000, step: 125, min: 2100 }, lives: 3, maxStars: 3, multiplier: 2,
  },
}

export const MODE_LIST = [MODES.aprender, MODES.treinar, MODES.desafio, MODES.superstar]

/** Fator do botão "Mais devagar". */
export const SLOW_FACTOR = 1.5

export const DANCE_CONFIG = {
  perfectPoints: 150,
  goodPoints: 100,
  /** Aprender: acerto depois de errar o mesmo passo */
  retryPoints: 50,
  /** fração da janela em que o toque vale "Perfeito!" */
  perfectRatio: 0.5,
  comboStep: 10,
  comboCap: 10,
  roundBonusPerMove: 50,
}

const ramp = (r: Ramp, round: number) => Math.max(r.min, r.start - r.step * round)

export function showStepMs(mode: ModeId, round: number, slow = false): number {
  return Math.round(ramp(MODES[mode].show, round) * (slow ? SLOW_FACTOR : 1))
}

export function windowMs(mode: ModeId, round: number, slow = false): number | null {
  const w = MODES[mode].window
  return w ? Math.round(ramp(w, round) * (slow ? SLOW_FACTOR : 1)) : null
}

/* ═════════ Sequências ═════════ */

function randomMove(rng: Rng, avoid?: MoveId): MoveId {
  const pool = avoid ? MOVE_IDS.filter((m) => m !== avoid) : MOVE_IDS
  return pool[Math.floor(rng() * pool.length)]
}

/**
 * Gera todas as rodadas do modo de uma vez (determinístico com o mesmo `rng`).
 * - Aprender: os 8 comandos, cada um uma vez, em ordem embaralhada.
 * - Demais: quando o tamanho cresce, a rodada repete a anterior e acrescenta 1 passo (fácil de lembrar);
 *   quando o tamanho se mantém, é uma sequência nova. Nunca há o mesmo passo duas vezes seguidas.
 */
export function generateSequences(mode: ModeId, rng: Rng = Math.random): MoveId[][] {
  if (mode === 'aprender') return shuffle(MOVE_IDS, rng).map((m) => [m])
  const out: MoveId[][] = []
  for (const len of MODES[mode].lengths) {
    const prev = out[out.length - 1]
    let seq: MoveId[] = prev && len === prev.length + 1 ? [...prev] : []
    while (seq.length < len) seq = [...seq, randomMove(rng, seq[seq.length - 1])]
    out.push(seq)
  }
  return out
}

/* ═════════ Estado da partida ═════════ */

export type Phase = 'show' | 'input' | 'roundClear' | 'retry' | 'over'
export type Judgement = 'perfect' | 'good' | 'miss' | 'late'

export interface DanceState {
  mode: ModeId
  slow: boolean
  sequences: MoveId[][]
  round: number
  step: number
  phase: Phase
  score: number
  combo: number
  maxCombo: number
  hits: number
  perfects: number
  misses: number
  lates: number
  lives: number | null
  roundsCleared: number
  /** erros na rodada atual (Aprender dá menos pontos depois de errar) */
  roundErrors: number
  /** contador de toques válidos: muda a cada jogada aceita */
  taps: number
  last: { judgement: Judgement; move: MoveId; expected: MoveId } | null
}

export function createGame(mode: ModeId, rng: Rng = Math.random, slow = false): DanceState {
  return {
    mode, slow, sequences: generateSequences(mode, rng), round: 0, step: 0, phase: 'show',
    score: 0, combo: 0, maxCombo: 0, hits: 0, perfects: 0, misses: 0, lates: 0,
    lives: MODES[mode].lives, roundsCleared: 0, roundErrors: 0, taps: 0, last: null,
  }
}

export const currentSequence = (s: DanceState) => s.sequences[s.round]
export const totalRounds = (s: DanceState) => s.sequences.length
export const expectedMove = (s: DanceState): MoveId | undefined => s.sequences[s.round]?.[s.step]
export const isTimed = (s: DanceState) => MODES[s.mode].window !== null
export const livesLost = (s: DanceState) => (s.lives === null ? 0 : (MODES[s.mode].lives ?? 0) - s.lives)
export const isWon = (s: DanceState) => s.phase === 'over' && s.roundsCleared === s.sequences.length

/** Fim da demonstração: começa a vez da criança. */
export const startInput = (s: DanceState): DanceState => (s.phase === 'show' ? { ...s, phase: 'input', step: 0 } : s)

export function comboBonus(combo: number): number {
  return DANCE_CONFIG.comboStep * Math.min(Math.max(combo - 1, 0), DANCE_CONFIG.comboCap)
}

function judge(s: DanceState, elapsedMs: number): 'perfect' | 'good' {
  const w = windowMs(s.mode, s.round, s.slow)
  if (w === null) return 'good'
  return elapsedMs <= w * DANCE_CONFIG.perfectRatio ? 'perfect' : 'good'
}

function fail(s: DanceState, judgement: 'miss' | 'late', move: MoveId): DanceState {
  const expected = expectedMove(s)!
  const lives = s.lives === null ? null : s.lives - 1
  const base = {
    ...s, combo: 0, roundErrors: s.roundErrors + 1, taps: s.taps + 1,
    misses: s.misses + (judgement === 'miss' ? 1 : 0), lates: s.lates + (judgement === 'late' ? 1 : 0),
    lives, last: { judgement, move, expected },
  }
  if (lives !== null && lives <= 0) return { ...base, phase: 'over' }
  // Aprender: tenta o mesmo passo de novo na hora. Demais: a rodada é mostrada outra vez.
  if (s.mode === 'aprender') return base
  return { ...base, phase: 'retry' }
}

/**
 * A criança tocou `move`, `elapsedMs` depois do início da janela do passo.
 * Retorna o MESMO objeto se o toque não for aceito (ex.: durante a demonstração).
 */
export function tap(s: DanceState, move: MoveId, elapsedMs = 0): DanceState {
  if (s.phase !== 'input') return s
  const expected = expectedMove(s)!
  if (move !== expected) return fail(s, 'miss', move)
  const w = windowMs(s.mode, s.round, s.slow)
  if (w !== null && elapsedMs > w) return fail(s, 'late', move)

  const c = DANCE_CONFIG
  const judgement = judge(s, elapsedMs)
  const combo = s.combo + 1
  const base = s.mode === 'aprender' && s.roundErrors > 0 ? c.retryPoints : judgement === 'perfect' ? c.perfectPoints : c.goodPoints
  let score = s.score + Math.round((base + comboBonus(combo)) * MODES[s.mode].multiplier)
  const step = s.step + 1
  const seq = currentSequence(s)
  const cleared = step === seq.length
  if (cleared) score += Math.round(c.roundBonusPerMove * seq.length * MODES[s.mode].multiplier)
  return {
    ...s, step, score, combo, maxCombo: Math.max(s.maxCombo, combo), hits: s.hits + 1,
    perfects: s.perfects + (judgement === 'perfect' ? 1 : 0), taps: s.taps + 1,
    roundsCleared: s.roundsCleared + (cleared ? 1 : 0), phase: cleared ? 'roundClear' : 'input',
    last: { judgement, move, expected },
  }
}

/** A janela do passo acabou sem toque (só nos modos com tempo). */
export function timeout(s: DanceState): DanceState {
  if (s.phase !== 'input' || !isTimed(s)) return s
  return fail(s, 'late', expectedMove(s)!)
}

/** Depois do feedback: próxima rodada (ou fim) / mostra de novo a mesma rodada. */
export function advance(s: DanceState): DanceState {
  if (s.phase === 'retry') return { ...s, phase: 'show', step: 0, last: null }
  if (s.phase !== 'roundClear') return s
  if (s.round + 1 >= s.sequences.length) return { ...s, phase: 'over' }
  return { ...s, phase: 'show', round: s.round + 1, step: 0, roundErrors: 0, last: null }
}

/* ═════════ Resultado ═════════ */

export function starsFor(s: DanceState): Stars {
  if (!isWon(s)) return 0
  const max = MODES[s.mode].maxStars
  let stars: Stars
  if (s.lives !== null) {
    const lost = livesLost(s)
    stars = lost === 0 ? 3 : lost === 1 ? 2 : 1
  } else {
    const errors = s.misses + s.lates
    stars = errors === 0 ? 3 : errors <= 2 ? 2 : 1
  }
  return Math.min(stars, max) as Stars
}

export function resultFor(s: DanceState): GameResult {
  const mode = MODES[s.mode]
  const won = isWon(s)
  const stars = starsFor(s)
  const message = won
    ? stars === 3 && s.mode === 'superstar'
      ? 'Show perfeito! Você é Superstar do Palco!'
      : `Coreografia completa no modo ${mode.label}!`
    : `Você dançou ${s.roundsCleared} de ${s.sequences.length} rodadas!`
  const stats: GameResult['stats'] = [
    { label: 'Modo', value: mode.label },
    { label: 'Rodadas', value: `${s.roundsCleared}/${s.sequences.length}` },
    { label: 'Acertos', value: s.hits },
    { label: 'Maior combo', value: s.maxCombo },
  ]
  if (isTimed(s)) stats.push({ label: 'Perfeitos', value: s.perfects })
  stats.push({ label: 'Erros', value: s.misses + s.lates })
  return {
    score: s.score,
    stars,
    completed: won && stars > 0,
    message,
    stats,
    records: [
      { key: `pontos-${s.mode}`, value: s.score, label: `Melhor pontuação (${mode.label})` },
      { key: `combo-${s.mode}`, value: s.maxCombo, label: `Maior combo (${mode.label})` },
    ],
  }
}
