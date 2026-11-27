import { useState, type FormEvent } from 'react'
import Modal from './Modal'
import { getPlayerName, setPlayerName, syncAll } from '../systems/ranking/ranking'
import { useProgress } from '../systems/progression/store'
import { play } from '../systems/audio/audio'

/** Pede o nome do jogador para aparecer no Ranking da festa. */
export default function PlayerNameModal({ onClose }: { onClose: (name: string) => void }) {
  const save = useProgress((s) => s.save)
  const [name, setName] = useState(getPlayerName)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    setPlayerName(clean)
    play('tap')
    void syncAll(save)
    onClose(clean)
  }

  return (
    <Modal onClose={() => onClose(getPlayerName())} small glow="#FFD66B">
      <form className="story player-name" onSubmit={submit}>
        <div className="story__icon">🏆</div>
        <h2>Como você se chama?</h2>
        <p>Seu nome vai aparecer no Ranking da festa!</p>
        <input
          className="mural-input"
          value={name}
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome ou apelido"
          aria-label="Seu nome"
          autoFocus
        />
        <button className="btn btn--play" type="submit" disabled={!name.trim()}>Pronto! ▶</button>
      </form>
    </Modal>
  )
}
