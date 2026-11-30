import { useEffect, useState } from 'react'
import CharacterArt from '../../art/CharacterArt'
import { characterById } from '../../data/characters'
import { play } from '../../systems/audio/audio'
import { HERO_IDS } from './creatures'

/** Abertura cinematográfica da Arena (4 cenas curtas). Toque avança; "Pular" encerra. */
const SCENES = [
  { id: 'dim', text: 'AS NOTAS MUSICAIS ESTÃO DESAPARECENDO…' },
  { id: 'portal', text: 'AS CRIATURAS DAS SOMBRAS ESTÃO SE APROXIMANDO!' },
  { id: 'prisma', text: 'PRISMA, É HORA DE RESTAURAR A HARMONIA!' },
  { id: 'enter', text: 'ENTRAR NA BATALHA!' },
] as const

const SCENE_MS = 2800
export const INTRO_KEY = 'kpop-universe:arena-intro-vista'

export default function ArenaIntro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  const last = i === SCENES.length - 1

  useEffect(() => {
    if (last) return
    const t = setTimeout(() => setI((n) => n + 1), SCENE_MS)
    return () => clearTimeout(t)
  }, [i, last])

  const done = () => {
    localStorage.setItem(INTRO_KEY, '1')
    play('tap')
    onDone()
  }
  const next = () => (last ? done() : setI((n) => n + 1))
  const scene = SCENES[i]

  return (
    <div className={`arena-cine arena-cine--${scene.id}`} role="dialog" aria-modal="true" aria-label="Abertura da Arena Mágica" onClick={next}>
      <button className="arena-cine__skip" onClick={(e) => { e.stopPropagation(); done() }}>Pular ⏭</button>
      <div key={scene.id} className="arena-cine__scene">
        {scene.id === 'dim' && (
          <div className="arena-cine__crystals" aria-hidden="true">
            {['#F45BB5', '#9B5CFF', '#54DFF0', '#FFD66B', '#5FF5C8'].map((c, n) => (
              <i key={c} style={{ ['--c' as string]: c, animationDelay: `${0.3 + n * 0.25}s` }}>♪</i>
            ))}
          </div>
        )}
        {scene.id === 'portal' && (
          <div className="arena-cine__portal" aria-hidden="true"><span /><span /><span /></div>
        )}
        {scene.id === 'prisma' && (
          <div className="arena-cine__heroes">
            {HERO_IDS.map((id, n) => {
              const ch = characterById(id)
              return ch ? (
                <span key={id} style={{ animationDelay: `${n * 0.3}s` }}>
                  <CharacterArt character={ch} crop="bust" size={84} title={ch.name} />
                  <b>{ch.name}</b>
                </span>
              ) : null
            })}
          </div>
        )}
        {scene.id === 'enter' && <div className="arena-cine__platform" aria-hidden="true"><span /></div>}
        <p className="arena-cine__text">{scene.text}</p>
        {last
          ? <button className="btn btn--play" autoFocus onClick={(e) => { e.stopPropagation(); done() }}>⚔️ Vamos lá!</button>
          : <small className="arena-cine__tap">toque para continuar</small>}
      </div>
      <ol className="arena-cine__dots" aria-hidden="true">{SCENES.map((s, n) => <li key={s.id} className={n === i ? 'on' : ''} />)}</ol>
    </div>
  )
}
