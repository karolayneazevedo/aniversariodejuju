import { useEffect, useState } from 'react'
import TopBar from '../components/TopBar'
import PlayerNameModal from '../components/PlayerNameModal'
import { gameById } from '../data/games'
import { useProgress } from '../systems/progression/store'
import { fetchRanking, getPlayerName, RANKED_GAMES, type RankRow } from '../systems/ranking/ranking'
import { isDemo } from '../systems/supabase'
import { iconArt } from '../art/assets'
import type { GameId } from '../types'

const MEDALS = ['🥇', '🥈', '🥉']

export default function RankingPage() {
  const save = useProgress((s) => s.save)
  const [tab, setTab] = useState<'total' | GameId>('total')
  const [rows, setRows] = useState<RankRow[] | null>(null)
  const [error, setError] = useState('')
  const [name, setName] = useState(getPlayerName)
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => fetchRanking(save)
      .then((r) => { if (alive) { setRows(r); setError('') } })
      .catch(() => { if (alive) setError('Não consegui carregar o ranking. Confira a internet.') })
    void load()
    const t = setInterval(load, 20000) // atualiza sozinho durante a festa
    return () => { alive = false; clearInterval(t) }
  }, [save, name])

  const scoreOf = (r: RankRow) => (tab === 'total' ? r.total : r.games[tab] ?? 0)
  const list = (rows ?? []).filter((r) => scoreOf(r) > 0).sort((a, b) => scoreOf(b) - scoreOf(a))

  return (
    <section className="screen hall ranking">
      <TopBar back="/" backLabel="Início" />
      <h1 className="map__title">🏆 Ranking da Festa</h1>
      <p className="center">
        {name ? <>Jogando como <b>{name}</b> </> : 'Você ainda não colocou seu nome. '}
        <button className="btn btn--link" onClick={() => setAsking(true)}>{name ? '✏️ trocar' : '✏️ colocar meu nome'}</button>
      </p>

      <div className="ranking__tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'total'} className={tab === 'total' ? 'on' : ''} onClick={() => setTab('total')}>⭐ Geral</button>
        {RANKED_GAMES.map((g) => {
          const meta = gameById(g)!
          const icon = iconArt(g)
          return (
            <button key={g} role="tab" aria-selected={tab === g} className={tab === g ? 'on' : ''} onClick={() => setTab(g)} title={meta.name}>
              {icon ? <img src={icon} alt="" /> : meta.icon} <span>{meta.name}</span>
            </button>
          )
        })}
      </div>

      {error && <p className="mural-error center">{error}</p>}
      {rows === null && !error && <p className="muted center">Carregando…</p>}
      {rows !== null && list.length === 0 && <p className="muted center">Ninguém pontuou aqui ainda. Seja o primeiro!</p>}

      <ol className="ranking__list">
        {list.slice(0, 50).map((r, i) => (
          <li key={`${r.name}-${i}`} className={r.me ? 'me' : ''}>
            <span className="ranking__pos">{MEDALS[i] ?? `${i + 1}º`}</span>
            <span className="ranking__name">{r.name}{r.me && ' (você)'}</span>
            <span className="ranking__score">{scoreOf(r).toLocaleString('pt-BR')}</span>
          </li>
        ))}
      </ol>
      {isDemo && <p className="muted center"><small>Modo demonstração: o ranking mostra só este aparelho até o Supabase ser configurado.</small></p>}

      {asking && <PlayerNameModal onClose={(n) => { setName(n); setAsking(false) }} />}
    </section>
  )
}
