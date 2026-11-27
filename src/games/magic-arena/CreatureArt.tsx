import { creatureArt } from '../../art/assets'
import { useId, type ReactElement } from 'react'

// Arte provisória (vetorial, original) das criaturas da Arena Mágica.
// Fofas e misteriosas — nada assustador. Substituível pela arte final mantendo o mesmo `id`.

export type CreatureArtId = 'sombrinha' | 'estatico' | 'desafinado' | 'ecoador' | 'golem' | 'rei'

const eye = (cx: number, cy: number, r: number, iris = '#21113F') => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#fff" />
    <circle cx={cx + r * 0.15} cy={cy + r * 0.1} r={r * 0.6} fill={iris} />
    <circle cx={cx + r * 0.35} cy={cy - r * 0.3} r={r * 0.22} fill="#fff" />
  </g>
)

const blush = (cx: number, cy: number) => <ellipse cx={cx} cy={cy} rx="6" ry="3.5" fill="#ff9ad5" opacity=".55" />

function art(id: CreatureArtId, g: (n: string) => string): ReactElement {
  switch (id) {
    case 'sombrinha':
      return (
        <>
          <defs>
            <radialGradient id={g('smoke')} cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#8a63d2" />
              <stop offset="100%" stopColor="#3B2470" />
            </radialGradient>
          </defs>
          <g fill={`url(#${g('smoke')})`}>
            <circle cx="60" cy="62" r="34" />
            <circle cx="34" cy="78" r="16" />
            <circle cx="86" cy="78" r="16" />
            <circle cx="46" cy="36" r="14" />
            <circle cx="76" cy="38" r="12" />
            <circle cx="60" cy="96" r="12" />
          </g>
          <circle cx="30" cy="34" r="5" fill="#8a63d2" opacity=".6" />
          <circle cx="94" cy="46" r="4" fill="#8a63d2" opacity=".6" />
          {eye(60, 58, 17, '#7138C8')}
          <path d="M50,82 Q60,90 70,82" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          {blush(40, 76)}{blush(80, 76)}
        </>
      )
    case 'estatico':
      return (
        <>
          <defs>
            <pattern id={g('noise')} width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#7d8fb3" />
              <rect width="4" height="4" fill="#9fb0d1" />
              <rect x="4" y="4" width="4" height="4" fill="#5f7096" />
            </pattern>
          </defs>
          <rect x="22" y="26" width="76" height="72" rx="14" fill={`url(#${g('noise')})`} stroke="#c9d6f2" strokeWidth="3" />
          <path d="M40,26 L32,10 M80,26 L90,10" stroke="#c9d6f2" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="10" r="4" fill="#54DFF0" />
          <circle cx="90" cy="10" r="4" fill="#54DFF0" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x="26" y={38 + i * 16} width="68" height="2" fill="#ffffff44" />)}
          <rect x="38" y="48" width="12" height="12" fill="#fff" />
          <rect x="70" y="48" width="12" height="12" fill="#fff" />
          <rect x="42" y="52" width="6" height="6" fill="#21113F" />
          <rect x="72" y="52" width="6" height="6" fill="#21113F" />
          <path d="M36,42 L52,46 M84,42 L68,46" stroke="#21113F" strokeWidth="3" strokeLinecap="round" />
          <path d="M48,80 h6 v-4 h12 v4 h6" fill="none" stroke="#21113F" strokeWidth="3" />
          <rect x="34" y="96" width="12" height="10" rx="3" fill="#5f7096" />
          <rect x="74" y="96" width="12" height="10" rx="3" fill="#5f7096" />
        </>
      )
    case 'desafinado':
      return (
        <>
          <path d="M38,40 L30,12 M30,12 L24,16 M30,12 L34,8" stroke="#d9e36b" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M82,40 L94,16 M94,16 L88,12 M94,16 L100,18" stroke="#d9e36b" strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="60" cy="70" rx="36" ry="34" fill="#B8F04A" />
          <ellipse cx="60" cy="78" rx="22" ry="18" fill="#dcff8f" />
          <path d="M24,64 Q10,58 14,74 Q20,74 26,72 Z" fill="#9fd43a" />
          <path d="M96,64 Q110,58 106,74 Q100,74 94,72 Z" fill="#9fd43a" />
          {eye(46, 62, 9)}
          {eye(74, 58, 11)}
          <path d="M48,84 Q54,92 60,84 Q66,92 74,84" fill="none" stroke="#21113F" strokeWidth="3" strokeLinecap="round" />
          <text x="98" y="40" fontSize="16" fill="#FFD66B">♪</text>
          <text x="12" y="44" fontSize="12" fill="#FFD66B" transform="rotate(-20 12 44)">♫</text>
          {blush(36, 76)}{blush(84, 74)}
        </>
      )
    case 'ecoador':
      return (
        <>
          <g fill="#7a1c56" stroke="#e26bb2" strokeWidth="2">
            <path d="M44,58 Q20,30 6,48 Q14,52 12,62 Q22,60 26,70 Q34,62 44,70 Z" />
            <path d="M76,58 Q100,30 114,48 Q106,52 108,62 Q98,60 94,70 Q86,62 76,70 Z" />
          </g>
          <circle cx="22" cy="52" r="7" fill="#21113F" stroke="#e26bb2" strokeWidth="2" />
          <circle cx="22" cy="52" r="3" fill="#e26bb2" />
          <circle cx="98" cy="52" r="7" fill="#21113F" stroke="#e26bb2" strokeWidth="2" />
          <circle cx="98" cy="52" r="3" fill="#e26bb2" />
          <path d="M42,40 L46,24 L54,36 M78,40 L74,24 L66,36" fill="#B0287A" />
          <ellipse cx="60" cy="62" rx="22" ry="26" fill="#B0287A" />
          {eye(51, 56, 8)}
          {eye(69, 56, 8)}
          <path d="M54,72 Q60,78 66,72" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M56,73 l2,4 l2,-4" fill="#fff" />
          {[0, 1].map((i) => <path key={i} d={`M${4 - i * 2},${80 + i * 6} q6,-6 12,0`} fill="none" stroke="#e26bb2" strokeWidth="2" opacity=".6" />)}
        </>
      )
    case 'golem':
      return (
        <>
          <defs>
            <linearGradient id={g('cr')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#efe4ff" />
              <stop offset="55%" stopColor="#BDA7FF" />
              <stop offset="100%" stopColor="#7d62c9" />
            </linearGradient>
          </defs>
          <g fill={`url(#${g('cr')})`} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round">
            <path d="M14,70 L26,52 L36,74 L26,92 Z" />
            <path d="M106,70 L94,52 L84,74 L94,92 Z" />
            <path d="M34,48 L60,24 L86,48 L90,96 L30,96 Z" />
            <path d="M42,30 L50,10 L58,26 Z" />
            <path d="M64,26 L72,12 L78,32 Z" />
            <path d="M34,96 L44,96 L42,110 L30,110 Z" />
            <path d="M76,96 L86,96 L90,110 L78,110 Z" />
          </g>
          <path d="M70,40 L64,54 L72,62 L66,76" fill="none" stroke="#4a3a7a" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M40,80 L48,86" stroke="#4a3a7a" strokeWidth="2" strokeLinecap="round" />
          {/* olhos sonolentos */}
          <path d="M44,60 Q50,64 56,60" fill="none" stroke="#21113F" strokeWidth="3" strokeLinecap="round" />
          <path d="M64,60 Q70,64 76,60" fill="none" stroke="#21113F" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="60" cy="76" rx="5" ry="4" fill="#21113F" opacity=".7" />
          <text x="86" y="30" fontSize="14" fill="#fff" fontFamily="Fredoka, sans-serif" fontWeight="700">z</text>
          <text x="96" y="18" fontSize="10" fill="#fff" fontFamily="Fredoka, sans-serif" fontWeight="700">z</text>
          {blush(42, 70)}{blush(78, 70)}
        </>
      )
    case 'rei':
      return (
        <>
          <defs>
            <linearGradient id={g('cloak')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4a2a8f" />
              <stop offset="100%" stopColor="#1a0b3d" />
            </linearGradient>
            <radialGradient id={g('face')} cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#3d2a75" />
              <stop offset="100%" stopColor="#140830" />
            </radialGradient>
          </defs>
          <path d="M60,20 Q96,30 100,112 L20,112 Q24,30 60,20 Z" fill={`url(#${g('cloak')})`} stroke="#9B5CFF" strokeWidth="2" />
          {[[34, 92], [48, 102], [78, 96], [88, 84], [30, 70], [62, 106]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#BDA7FF" opacity=".8" />
          ))}
          <ellipse cx="60" cy="54" rx="20" ry="22" fill={`url(#${g('face')})`} />
          <path d="M42,30 L46,16 L53,26 L60,12 L67,26 L74,16 L78,30 Z" fill="#FFD66B" stroke="#fff3c4" strokeWidth="1" />
          <circle cx="60" cy="22" r="2.5" fill="#54DFF0" />
          {/* olhos brilhantes, calmos e um pouco tristes */}
          <ellipse cx="52" cy="54" rx="4" ry="5" fill="#BDA7FF" />
          <ellipse cx="68" cy="54" rx="4" ry="5" fill="#BDA7FF" />
          <circle cx="53" cy="52" r="1.4" fill="#fff" />
          <circle cx="69" cy="52" r="1.4" fill="#fff" />
          <path d="M54,66 Q60,63 66,66" fill="none" stroke="#BDA7FF" strokeWidth="2" strokeLinecap="round" />
          <path d="M30,74 Q20,86 28,96" fill="none" stroke="#9B5CFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M90,74 Q102,80 100,92" fill="none" stroke="#9B5CFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M100,92 L104,64" stroke="#cfe9ff" strokeWidth="3" strokeLinecap="round" />
          <circle cx="104" cy="62" r="4" fill="#cfe9ff" />
        </>
      )
  }
}

export default function CreatureArt({ id, size = 120, title }: { id: CreatureArtId; size?: number; title?: string }) {
  const uid = useId().replace(/:/g, '')
  const g = (n: string) => `${n}-${uid}`
  // arte final (src/assets/creatures/<id>.webp) quando existir; senão, o desenho vetorial
  const photo = creatureArt(id)
  if (photo) return <img className="arena-creature-art" src={photo} width={size} height={size} alt={title ?? id} draggable={false} style={{ objectFit: 'contain' }} />
  return (
    <svg className="arena-creature-art" viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={title ?? id}>
      {art(id, g)}
    </svg>
  )
}
