import type { Stars } from '../types'

export default function StarRating({ stars, animate = false, size = 'md' }: { stars: Stars | number; animate?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`stars stars--${size}`} aria-label={`${stars} de 3 estrelas`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`star ${i <= stars ? 'star--on' : ''} ${animate ? 'star--pop' : ''}`} style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
          ★
        </span>
      ))}
    </span>
  )
}
