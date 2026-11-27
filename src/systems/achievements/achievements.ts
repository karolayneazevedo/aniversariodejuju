import type { SaveData } from '../../types'
import { GAME_IDS } from '../../data/games'

export interface AchievementDef {
  id: string
  name: string
  description: string
  icon: string
  check: (save: SaveData) => boolean
}

const stars = (save: SaveData, id: keyof SaveData['games']) => save.games[id]?.bestStars ?? 0

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primeira-missao', name: 'Primeira Missão', description: 'Complete um jogo.', icon: '🚀',
    check: (s) => Object.values(s.games).some((g) => (g?.completed ?? 0) > 0) },
  { id: 'explorador', name: 'Explorador do Universo', description: 'Jogue os sete jogos.', icon: '🧭',
    check: (s) => GAME_IDS.every((id) => (s.games[id]?.played ?? 0) > 0) },
  { id: 'universo-completo', name: 'Universo Completo', description: 'Recupere as sete notas.', icon: '🌌',
    check: (s) => s.notes.length >= 7 },
  { id: 'colecionador', name: 'Colecionador de Medalhas', description: 'Ganhe as sete medalhas.', icon: '🏅',
    check: (s) => s.medals.length >= 7 },
  { id: 'mestre-ritmo', name: 'Mestre do Ritmo', description: '3 estrelas no Dance Challenge.', icon: '🎶',
    check: (s) => stars(s, 'dance-challenge') >= 3 },
  { id: 'estrategista', name: 'Estrategista', description: '3 estrelas na Arena Mágica.', icon: '🛡️',
    check: (s) => stars(s, 'magic-arena') >= 3 },
  { id: 'criador-estrelas', name: 'Amigo da Festa', description: 'Deixe seu primeiro recado no Mural da Festa.', icon: '💌',
    check: (s) => (s.games.mural?.completed ?? 0) >= 1 },
  { id: 'lenda-kpop', name: 'Lenda K-pop', description: '3 estrelas em todos os jogos.', icon: '👑',
    check: (s) => GAME_IDS.every((id) => stars(s, id) >= 3) },
]

export function newlyUnlocked(save: SaveData): string[] {
  return ACHIEVEMENTS.filter((a) => !save.achievements.includes(a.id) && a.check(save)).map((a) => a.id)
}
