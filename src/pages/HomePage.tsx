import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../art/Logo'
import CharacterArt from '../art/CharacterArt'
import SoundToggle from '../components/SoundToggle'
import Modal from '../components/Modal'
import { characterById } from '../data/characters'
import { useProgress } from '../systems/progression/store'
import { play } from '../systems/audio/audio'
import { backgroundArt } from '../art/assets'

// Capa ilustrada (src/assets/backgrounds/capa.webp). Os botões desenhados nela ganham áreas clicáveis
// por cima, em % da imagem (1672 × 941). Sem a imagem, a tela inicial antiga aparece.
const COVER = backgroundArt('capa')
const HOTSPOTS = [
  { id: 'jogar', label: 'Jogar', left: 75.2, top: 34.3, width: 23.2, height: 11.2 },
  { id: 'minijogos', label: 'Minijogos', left: 79.1, top: 48.1, width: 19.0, height: 7.3 },
  { id: 'ranking', label: 'Ranking', left: 79.7, top: 58.2, width: 18.4, height: 6.9 },
  { id: 'opcoes', label: 'Opções', left: 80.7, top: 67.3, width: 17.4, height: 7.1 },
] as const

const FEATURED = ['zoey', 'rumi', 'jinu', 'mira']

const STORY = [
  { icon: '🎤', title: 'O Véu de Luz', text: 'As idols da PRISMA cantam para manter o Véu de Luz — a barreira mágica que protege o mundo dos demônios.' },
  { icon: '👺', title: 'As notas sumiram!', text: 'O Rei das Sombras enviou a ECLIPSE, uma boy band de demônios, para roubar as sete notas mágicas. Sem elas, o Véu está apagando!' },
  { icon: '✨', title: 'Precisamos de você!', text: 'Entre nos sete portais, vença os desafios e recupere as notas para salvar o K-POP UNIVERSE!' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const save = useProgress((s) => s.save)
  const markStorySeen = useProgress((s) => s.markStorySeen)
  const [storyStep, setStoryStep] = useState<number | null>(save.seenStory ? null : 0)
  const [options, setOptions] = useState(false)

  const go = (path: string) => { play('tap'); navigate(path) }
  const closeStory = () => { setStoryStep(null); markStorySeen() }

  const story = storyStep !== null && (
    <Modal onClose={closeStory} small glow="#9B5CFF">
      <div className="story">
        <div className="story__icon">{STORY[storyStep].icon}</div>
        <h2>{STORY[storyStep].title}</h2>
        <p>{STORY[storyStep].text}</p>
        <div className="story__dots">{STORY.map((_, i) => <span key={i} className={i === storyStep ? 'on' : ''} />)}</div>
        {storyStep < STORY.length - 1 ? (
          <button className="btn btn--play" onClick={() => { play('tap'); setStoryStep(storyStep + 1) }}>Próximo ▶</button>
        ) : (
          <button className="btn btn--play" onClick={() => { closeStory(); go('/mapa') }}>Vamos lá! ▶</button>
        )}
      </div>
    </Modal>
  )

  if (COVER) {
    const onHotspot = (id: (typeof HOTSPOTS)[number]['id']) => {
      if (id === 'opcoes') { play('tap'); setOptions(true) } else go(id === 'ranking' ? '/ranking' : '/mapa')
    }
    return (
      <section className="screen cover">
        <div className="cover__poster">
          <img className="cover__img" src={COVER} fetchPriority="high" alt="Ana Julia 8 anos: as idols cantando no palco" draggable={false} />
          {HOTSPOTS.map((h) => (
            <button
              key={h.id}
              className="cover__hotspot"
              style={{ left: `${h.left}%`, top: `${h.top}%`, width: `${h.width}%`, height: `${h.height}%` }}
              aria-label={h.label}
              onClick={() => onHotspot(h.id)}
            />
          ))}
        </div>
        {/* no celular em pé os botões da imagem ficam pequenos: repete os principais embaixo */}
        <div className="cover__actions">
          <button className="btn btn--play" onClick={() => go('/mapa')}>▶ JOGAR</button>
          <div className="home__row">
            <button className="btn btn--ghost" onClick={() => go('/ranking')}>🏆 Ranking</button>
            <button className="btn btn--ghost" onClick={() => { play('tap'); setOptions(true) }}>⚙️ Opções</button>
          </div>
        </div>
        <p className="fan-note">Jogo feito por fã, sem fins lucrativos. Não é um produto oficial.</p>

        {options && (
          <Modal onClose={() => setOptions(false)} small glow="#9B5CFF">
            <div className="story">
              <h2>⚙️ Opções</h2>
              <div className="cover__options">
                <SoundToggle />
                <button className="btn btn--ghost" onClick={() => go('/conquistas')}>🎖️ Conquistas</button>
                <button className="btn btn--ghost" onClick={() => go('/personagens')}>✨ Personagens</button>
                <button className="btn btn--ghost" onClick={() => go('/certificados')}>📜 Certificados</button>
                <button className="btn btn--ghost" onClick={() => { setOptions(false); setStoryStep(0) }}>📖 Ver a história</button>
              </div>
            </div>
          </Modal>
        )}
        {story}
      </section>
    )
  }

  return (
    <section className="screen home">
      <div className="home__corner"><SoundToggle /></div>
      <div className="home__birthday">🎂 Feliz aniversário, Juju! 🎉</div>
      <Logo litNotes={save.notes} />
      <p className="home__subtitle">THE SEVEN LOST NOTES</p>

      <div className="home__stage">
        {FEATURED.map((id, i) => {
          const c = characterById(id)!
          return (
            <div key={id} className={`home__hero home__hero--${i}`}>
              <CharacterArt character={c} size={190} title={c.name} className="float" />
            </div>
          )
        })}
        <div className="home__spotlight" />
      </div>

      <div className="home__actions">
        <button className="btn btn--play" onClick={() => go('/mapa')}>▶ JOGAR</button>
        <div className="home__row">
          <button className="btn btn--ghost" onClick={() => go('/conquistas')}>🏆 Conquistas</button>
          <button className="btn btn--ghost" onClick={() => go('/certificados')}>📜 Certificados</button>
          <button className="btn btn--ghost" onClick={() => go('/personagens')}>✨ Personagens</button>
        </div>
        <button className="btn btn--link" onClick={() => setStoryStep(0)}>📖 Ver a história</button>
      </div>
      <p className="fan-note">Jogo feito por fã, sem fins lucrativos. Não é um produto oficial.</p>

      {story}
    </section>
  )
}
