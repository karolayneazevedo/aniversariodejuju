import { useId } from 'react'

/**
 * Símbolos mágicos vetoriais (placeholders das cartas e ícones).
 * Substituíveis pelas artes finais via manifesto de assets.
 */
export type SymbolId = 'gem' | 'moon' | 'mic' | 'crown' | 'heart' | 'note' | 'fan' | 'bolt' | 'mask' | 'spirit'

export const SYMBOLS: Record<SymbolId, { label: string; color: string }> = {
  gem: { label: 'Cristal', color: '#54DFF0' },
  moon: { label: 'Lua', color: '#BDA7FF' },
  mic: { label: 'Microfone', color: '#F45BB5' },
  crown: { label: 'Coroa', color: '#FFD66B' },
  heart: { label: 'Coração', color: '#FFB9DC' },
  note: { label: 'Nota musical', color: '#4A7DFF' },
  fan: { label: 'Leque', color: '#FF8A5C' },
  bolt: { label: 'Raio', color: '#FFE36B' },
  mask: { label: 'Máscara de demônio', color: '#c45cff' },
  spirit: { label: 'Espírito', color: '#9B5CFF' },
}

const PATHS: Record<SymbolId, JSX.Element> = {
  gem: (<><path d="M30,38 L50,18 L70,38 L50,84 Z" /><path d="M30,38 H70 M42,38 L50,84 L58,38 M40,28 L44,38 M60,28 L56,38" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /></>),
  moon: <path d="M62,16 A34,34 0 1,0 80,70 A27,27 0 1,1 62,16 Z" />,
  mic: (<><rect x="38" y="14" width="24" height="38" rx="12" /><path d="M30,44 A20,20 0 0,0 70,44" fill="none" stroke="currentColor" strokeWidth="5" /><rect x="47" y="62" width="6" height="16" /><rect x="36" y="78" width="28" height="6" rx="3" /></>),
  crown: (<><path d="M18,72 L22,30 L38,48 L50,22 L62,48 L78,30 L82,72 Z" /><rect x="18" y="72" width="64" height="9" rx="3" /></>),
  heart: <path d="M50,84 C14,60 14,22 36,22 C44,22 50,28 50,34 C50,28 56,22 64,22 C86,22 86,60 50,84 Z" />,
  note: (<><path d="M40,20 L76,12 V62" fill="none" stroke="currentColor" strokeWidth="6" /><path d="M40,20 V70" stroke="currentColor" strokeWidth="6" /><ellipse cx="32" cy="72" rx="11" ry="8" /><ellipse cx="68" cy="64" rx="11" ry="8" /></>),
  fan: (<><path d="M50,80 L14,40 A48,48 0 0,1 86,40 Z" /><path d="M50,80 L28,30 M50,80 L50,24 M50,80 L72,30" stroke="#fff" strokeOpacity=".5" strokeWidth="2" /></>),
  bolt: <path d="M56,10 L24,54 H46 L40,90 L76,42 H54 Z" />,
  mask: (<><path d="M20,30 Q50,8 80,30 Q86,62 50,86 Q14,62 20,30 Z" /><path d="M24,28 L18,10 L34,22 M76,28 L82,10 L66,22" /><ellipse cx="38" cy="46" rx="8" ry="5" fill="#21113F" /><ellipse cx="62" cy="46" rx="8" ry="5" fill="#21113F" /><path d="M36,64 Q50,74 64,64" fill="none" stroke="#21113F" strokeWidth="4" /></>),
  spirit: (<><path d="M24,84 V44 A26,26 0 0,1 76,44 V84 L66,76 L58,84 L50,76 L42,84 L34,76 Z" /><circle cx="40" cy="46" r="5" fill="#21113F" /><circle cx="60" cy="46" r="5" fill="#21113F" /></>),
}

export default function MagicSymbol({ id, size = 64 }: { id: SymbolId; size?: number }) {
  const uid = useId().replace(/:/g, '')
  const { color, label } = SYMBOLS[id]
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} style={{ color }}>
      <defs>
        <radialGradient id={`sg-${uid}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={color} stopOpacity=".7" />
        </radialGradient>
        <filter id={`glow-${uid}`}><feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g fill={`url(#sg-${uid})`} filter={`url(#glow-${uid})`}>{PATHS[id]}</g>
    </svg>
  )
}
