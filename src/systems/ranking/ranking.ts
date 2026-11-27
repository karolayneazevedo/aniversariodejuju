/**
 * Ranking da festa: cada aparelho manda o melhor placar de cada jogo com o nome do jogador.
 * O total de um jogador é a soma dos melhores placares dos jogos (o Mural não conta).
 * Sem Supabase configurado, o ranking mostra só os placares deste aparelho.
 */
import { isDemo, rpc } from '../supabase'
import type { GameId, SaveData } from '../../types'

const NAME_KEY = 'kpop-universe:player-name'
const DEVICE_KEY = 'kpop-universe:device-id'

/** Jogos que entram no ranking (o Mural da Festa não é uma partida). */
export const RANKED_GAMES: GameId[] = ['academy', 'star-sequences', 'magic-arena', 'memory', 'dance-challenge', 'detectives']

export const getPlayerName = () => localStorage.getItem(NAME_KEY)?.trim() ?? ''
export const setPlayerName = (name: string) => localStorage.setItem(NAME_KEY, name.trim().slice(0, 24))

function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export interface RankRow { name: string; total: number; games: Partial<Record<GameId, number>>; me: boolean }

/** Envia o melhor placar de um jogo (só o maior fica guardado no servidor). Falhas são ignoradas: o jogo continua. */
export async function submitScore(game: GameId, bestScore: number): Promise<void> {
  const name = getPlayerName()
  if (isDemo || !name || !RANKED_GAMES.includes(game) || bestScore <= 0) return
  try {
    await rpc('ranking_submit', { p_device: deviceId(), p_name: name, p_game: game, p_score: Math.round(bestScore) })
  } catch {
    // sem internet: o placar sobe de novo na próxima partida ou ao trocar o nome
  }
}

/** Reenvia todos os melhores placares (ao escolher ou trocar o nome). */
export async function syncAll(save: SaveData): Promise<void> {
  await Promise.all(RANKED_GAMES.map((g) => submitScore(g, save.games[g]?.bestScore ?? 0)))
}

export async function fetchRanking(save: SaveData): Promise<RankRow[]> {
  const mine: RankRow = {
    name: getPlayerName() || 'Você',
    games: Object.fromEntries(RANKED_GAMES.map((g) => [g, save.games[g]?.bestScore ?? 0])),
    total: RANKED_GAMES.reduce((sum, g) => sum + (save.games[g]?.bestScore ?? 0), 0),
    me: true,
  }
  if (isDemo) return [mine]
  const rows = await rpc<{ device: string; name: string; game: GameId; score: number }[]>('ranking_list', {})
  const me = deviceId()
  const byDevice = new Map<string, RankRow>()
  for (const r of rows) {
    const row = byDevice.get(r.device) ?? { name: r.name, total: 0, games: {}, me: r.device === me }
    row.games[r.game] = r.score
    row.total += r.score
    row.name = r.name
    byDevice.set(r.device, row)
  }
  return [...byDevice.values()].sort((a, b) => b.total - a.total)
}
