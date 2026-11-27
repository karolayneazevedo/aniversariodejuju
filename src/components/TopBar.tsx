import { useNavigate } from 'react-router-dom'
import Logo from '../art/Logo'
import SoundToggle from './SoundToggle'

export default function TopBar({ back = '/', backLabel = 'Voltar', onBack }: { back?: string; backLabel?: string; onBack?: () => void }) {
  const navigate = useNavigate()
  return (
    <header className="topbar">
      <button className="btn btn--back" onClick={() => (onBack ? onBack() : navigate(back))}>
        ← {backLabel}
      </button>
      <Logo small />
      <SoundToggle />
    </header>
  )
}
