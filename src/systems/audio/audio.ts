/**
 * Efeitos sonoros originais sintetizados com Web Audio (nada para baixar, sem licença).
 * O AudioContext só é criado no primeiro toque (exigência dos navegadores móveis).
 * Com o som desligado, nenhuma chamada toca nada.
 */
type Sfx = 'tap' | 'flip' | 'match' | 'miss' | 'success' | 'win' | 'reward' | 'lose'

let ctx: AudioContext | null = null
let enabled = true

export function setSoundEnabled(on: boolean) {
  enabled = on
}

function getCtx(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = getCtx()
  if (!c) return
  const t = c.currentTime + start
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

const NOTE = (semi: number) => 523.25 * Math.pow(2, semi / 12) // C5 como base

export function play(sfx: Sfx) {
  if (!enabled) return
  switch (sfx) {
    case 'tap': tone(NOTE(7), 0, 0.08, 'triangle', 0.12); break
    case 'flip': tone(NOTE(12), 0, 0.06, 'triangle', 0.1); break
    case 'match': [0, 4, 7].forEach((s, i) => tone(NOTE(s + 5), i * 0.07, 0.18, 'triangle')); break
    case 'miss': tone(NOTE(-5), 0, 0.15, 'sine', 0.12); tone(NOTE(-8), 0.1, 0.2, 'sine', 0.1); break
    case 'success': [0, 7, 12].forEach((s, i) => tone(NOTE(s), i * 0.08, 0.22, 'square', 0.07)); break
    case 'lose': [4, 2, 0].forEach((s, i) => tone(NOTE(s - 5), i * 0.15, 0.3, 'triangle', 0.1)); break
    case 'win':
      [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(NOTE(s), i * 0.11, 0.3, 'triangle', 0.14))
      tone(NOTE(-12), 0, 0.8, 'sine', 0.1)
      break
    case 'reward': [12, 16, 19, 24].forEach((s, i) => tone(NOTE(s), i * 0.06, 0.4, 'sine', 0.12)); break
  }
}

/** Toca uma nota musical arbitrária (usada por jogos de sequência e dança). */
export function playPitch(semitone: number, dur = 0.3) {
  tone(NOTE(semitone), 0, dur, 'triangle', 0.15)
}
