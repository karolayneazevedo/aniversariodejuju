import { useEffect } from 'react'
import { useProgress } from '../systems/progression/store'
import { play, setSoundEnabled } from '../systems/audio/audio'

export default function SoundToggle() {
  const sound = useProgress((s) => s.save.settings.sound)
  const setSound = useProgress((s) => s.setSound)
  useEffect(() => setSoundEnabled(sound), [sound])
  return (
    <button
      className="btn btn--icon"
      aria-pressed={sound}
      aria-label={sound ? 'Desligar som' : 'Ligar som'}
      onClick={() => {
        setSound(!sound)
        setSoundEnabled(!sound)
        if (!sound) play('tap')
      }}
    >
      {sound ? '🔊' : '🔇'}
    </button>
  )
}
