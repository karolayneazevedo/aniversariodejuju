import type { GameId, GameProgress, GameResult, NoteId, SaveData } from '../../types'
import { emptyProgress } from '../persistence/storage'
import { gameById } from '../../data/games'
import { newlyUnlocked } from '../achievements/achievements'

/** Regras de recompensa (valorizam a tentativa, não exigem perfeição):
 *  - Terminar a partida (qualquer pontuação) → nota mágica do jogo.
 *  - Estrelas ≥ `medalMinStars` do jogo (padrão 2) → medalha do jogo, uma única vez.
 *  - Conquistas especiais são avaliadas depois de cada partida.
 */
export const MEDAL_MIN_STARS = 2

export interface RewardSummary {
  newNote: NoteId | null
  newMedal: boolean
  newAchievements: string[]
  newBestScore: boolean
  /** chaves de recorde batidas nesta partida (não conta a primeira marca) */
  newRecords: string[]
}


export function markPlayed(save: SaveData, gameId: GameId): SaveData {
  const prev = save.games[gameId] ?? emptyProgress()
  return { ...save, games: { ...save.games, [gameId]: { ...prev, played: prev.played + 1 } } }
}

export function applyResult(save: SaveData, gameId: GameId, result: GameResult): { save: SaveData; rewards: RewardSummary } {
  const meta = gameById(gameId)!
  const prev = save.games[gameId] ?? emptyProgress()
  const records = { ...prev.records }
  const newRecords: string[] = []
  for (const { key, value, lowerIsBetter } of result.records ?? []) {
    const old = records[key]
    if (old === undefined || (lowerIsBetter ? value < old : value > old)) {
      records[key] = value
      if (old !== undefined) newRecords.push(key)
    }
  }
  const progress: GameProgress = {
    played: Math.max(prev.played, 1),
    completed: prev.completed + (result.completed ? 1 : 0),
    bestScore: Math.max(prev.bestScore, result.score),
    bestStars: Math.max(prev.bestStars, result.stars) as GameProgress['bestStars'],
    records,
  }
  let next: SaveData = { ...save, games: { ...save.games, [gameId]: progress } }

  let newNote: NoteId | null = null
  if (result.completed && !next.notes.includes(meta.note)) {
    newNote = meta.note
    next = { ...next, notes: [...next.notes, meta.note] }
  }
  let newMedal = false
  if (result.completed && result.stars >= (meta.medalMinStars ?? MEDAL_MIN_STARS) && !next.medals.includes(gameId)) {
    newMedal = true
    next = { ...next, medals: [...next.medals, gameId] }
  }
  const newAchievements = newlyUnlocked(next)
  if (newAchievements.length) next = { ...next, achievements: [...next.achievements, ...newAchievements] }

  return {
    save: next,
    rewards: { newNote, newMedal, newAchievements, newBestScore: result.score > prev.bestScore && prev.bestScore > 0, newRecords },
  }
}
