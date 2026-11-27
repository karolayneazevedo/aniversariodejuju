import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../art/Logo'
import CharacterArt from '../art/CharacterArt'
import SoundToggle from '../components/SoundToggle'
import Modal from '../components/Modal'
import { characterById } from '../data/characters'
import { useProgress } from '../systems/progression/store'
import { play } from '../systems/audio/audio'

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

  const go = (path: string) => { play('tap'); navigate(path) }
  const closeStory = () => { setStoryStep(null); markStorySeen() }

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

      {storyStep !== null && (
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
      )}
    </section>
  )
}
