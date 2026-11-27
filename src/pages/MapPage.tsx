import { iconArt } from '../art/assets'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PlayerNameModal from '../components/PlayerNameModal'
import { getPlayerName } from '../systems/ranking/ranking'
import TopBar from '../components/TopBar'
import StarRating from '../components/StarRating'
import { GAMES } from '../data/games'
import { noteById } from '../data/notes'
import { useProgress } from '../systems/progression/store'
import { play } from '../systems/audio/audio'

export default function MapPage() {
  const navigate = useNavigate()
  const save = useProgress((s) => s.save)
  const [name, setName] = useState(getPlayerName)
  // pede o nome na primeira vez, para o jogador aparecer no Ranking
  const [asking, setAsking] = useState(() => !getPlayerName())
  return (
    <section className="screen map">
      <TopBar back="/" backLabel="Início" />
      <h1 className="map__title">Escolha um portal</h1>
      <p className="map__player">
        {name ? <>Olá, <b>{name}</b>! </> : null}
        <button className="btn btn--link" onClick={() => setAsking(true)}>{name ? '✏️ trocar nome' : '✏️ colocar meu nome no ranking'}</button>
      </p>
      <p className="map__count">{save.notes.length} de 7 notas recuperadas</p>
      <div className="portals">
        {GAMES.map((g, i) => {
          const note = noteById(g.note)
          const got = save.notes.includes(g.note)
          return (
            <button
              key={g.id}
              className="portal"
              style={{ ['--c' as string]: g.color, animationDelay: `${i * 0.25}s` }}
              onClick={() => { play('tap'); navigate(`/jogos/${g.slug}`) }}
            >
              {iconArt(g.id) ? (
                <span className="portal__ring portal__ring--art"><img className="portal__img" src={iconArt(g.id)} alt="" draggable={false} /></span>
              ) : (
                <span className="portal__ring"><span className="portal__icon" aria-hidden="true">{g.icon}</span></span>
              )}
              <span className="portal__name">{g.name}</span>
              <span className="portal__desc">{g.description}</span>
              <span className="portal__status">
                <span className={`portal__note ${got ? 'lit' : ''}`} style={{ color: note.color }} title={note.name}>{note.symbol}</span>
                <StarRating stars={save.games[g.id]?.bestStars ?? 0} size="sm" />
              </span>
            </button>
          )
        })}
      </div>
      {asking && <PlayerNameModal onClose={(n) => { setName(n); setAsking(false) }} />}
    </section>
  )
}
