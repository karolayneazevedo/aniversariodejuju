import type { GameProgress, SaveData } from '../../types'
import { GAME_IDS } from '../../data/games'

/**
 * Persistência local versionada.
 * - Só guarda progresso de jogo (nenhum dado pessoal).
 * - Se o JSON estiver corrompido ou inválido, guarda um backup e recomeça do zero sem quebrar o jogo.
 * - `migrate` converte dados de versões antigas para a atual.
 */
export const STORAGE_KEY = 'kpop-universe:save'
export const BACKUP_KEY = 'kpop-universe:save-corrupted'
export const SAVE_VERSION = 1

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const emptyProgress = (): GameProgress => ({ played: 0, completed: 0, bestScore: 0, bestStars: 0, records: {} })

const allGames = () => Object.fromEntries(GAME_IDS.map((id) => [id, emptyProgress()])) as SaveData['games']

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)

function sanitizeGames(raw: unknown): SaveData['games'] {
  const games = allGames()
  if (!raw || typeof raw !== 'object') return games
  for (const id of GAME_IDS) {
    const g = (raw as Record<string, unknown>)[id]
    if (!g || typeof g !== 'object') continue
    const r = g as Record<string, unknown>
    const records: Record<string, number> = {}
    if (r.records && typeof r.records === 'object') {
      for (const [k, v] of Object.entries(r.records as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) records[k] = v
    }
    games[id] = {
      played: num(r.played),
      completed: num(r.completed),
      bestScore: num(r.bestScore),
      bestStars: Math.min(3, num(r.bestStars)) as GameProgress['bestStars'],
      records,
    }
  }
  return games
}

export function emptySave(): SaveData {
  return {
    version: SAVE_VERSION,
    games: allGames(),
    notes: [],
    medals: [],
    achievements: [],
    collectibles: [],
    creations: [],
    settings: { sound: false },
    seenStory: false,
  }
}

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
const unique = <T,>(a: T[]) => [...new Set(a)]

function migrate(raw: Record<string, unknown>): SaveData | null {
  const version = typeof raw.version === 'number' ? raw.version : 0
  if (version > SAVE_VERSION) return null // salvo por uma versão mais nova: não arriscar
  // v0 → v1: versão inicial; nada a converter ainda. Novas migrações entram aqui em ordem.
  const base = emptySave()
  const games = sanitizeGames(raw.games)
  const settings = raw.settings && typeof raw.settings === 'object' ? (raw.settings as Partial<SaveData['settings']>) : {}
  return {
    ...base,
    games,
    notes: isStringArray(raw.notes) ? (unique(raw.notes) as SaveData['notes']) : [],
    medals: isStringArray(raw.medals) ? (unique(raw.medals) as SaveData['medals']) : [],
    achievements: isStringArray(raw.achievements) ? unique(raw.achievements) : [],
    collectibles: isStringArray(raw.collectibles) ? raw.collectibles : [],
    creations: Array.isArray(raw.creations) ? raw.creations : [],
    settings: { sound: typeof settings.sound === 'boolean' ? settings.sound : false },
    seenStory: raw.seenStory === true,
    version: SAVE_VERSION,
  }
}

export function loadSave(store: KeyValueStore | undefined = safeLocalStorage()): SaveData {
  if (!store) return emptySave()
  let text: string | null
  try {
    text = store.getItem(STORAGE_KEY)
  } catch {
    return emptySave()
  }
  if (!text) return emptySave()
  try {
    const parsed: unknown = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('formato inválido')
    const data = migrate(parsed as Record<string, unknown>)
    if (!data) throw new Error('versão desconhecida')
    return data
  } catch {
    try {
      store.setItem(BACKUP_KEY, text)
      store.removeItem(STORAGE_KEY)
    } catch {
      /* armazenamento cheio ou bloqueado: segue com save vazio */
    }
    return emptySave()
  }
}

export function writeSave(data: SaveData, store: KeyValueStore | undefined = safeLocalStorage()): boolean {
  if (!store) return false
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false // modo anônimo do Safari, cota cheia etc.: o jogo continua funcionando sem salvar
  }
}

export function clearSave(store: KeyValueStore | undefined = safeLocalStorage()) {
  try {
    store?.removeItem(STORAGE_KEY)
  } catch {
    /* ignora */
  }
}

function safeLocalStorage(): KeyValueStore | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}
