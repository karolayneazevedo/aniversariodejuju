import { useEffect, type ReactNode } from 'react'

export default function Modal({ onClose, children, glow = '#F45BB5', small = false }: { onClose: () => void; children: ReactNode; glow?: string; small?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="sheet" onClick={onClose} role="dialog" aria-modal="true">
      <div className={`sheet__panel ${small ? 'sheet__panel--small' : ''}`} style={{ ['--glow' as string]: glow }} onClick={(e) => e.stopPropagation()}>
        <button className="sheet__close" onClick={onClose} aria-label="Fechar">✕</button>
        {children}
      </div>
    </div>
  )
}
