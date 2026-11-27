import { useId, type ReactElement } from 'react'
import type { AccessoryType, Bangs, HairStyle, Look } from '../data/characters'

// Ilustração vetorial de um personagem a partir da ficha `look`.
// Desenhado em camadas separadas (cabelo de trás, corpo, rosto, franja, acessório)
// para poder trocar peças no Idol Creator e reaproveitar em todos os jogos.

const HAIR_BACK: Record<HairStyle, ReactElement> = {
  long: <path d="M58,92 Q54,44 100,42 Q146,44 142,92 L152,215 Q126,230 100,222 Q74,230 48,215 Z" />,
  bob: <path d="M58,92 Q54,44 100,42 Q146,44 142,92 L148,138 Q124,130 100,132 Q76,130 52,138 Z" />,
  buns: (
    <>
      <circle cx="64" cy="52" r="20" />
      <circle cx="136" cy="52" r="20" />
      <path d="M60,96 Q56,46 100,44 Q144,46 140,96 Z" />
      <path d="M50,60 Q40,110 54,150 Q60,110 62,70 Z" />
      <path d="M150,60 Q160,110 146,150 Q140,110 138,70 Z" />
    </>
  ),
  curly: (
    <>
      {[
        [62, 70, 22], [78, 50, 22], [100, 44, 22], [122, 50, 22], [138, 70, 22],
        [56, 98, 20], [144, 98, 20], [58, 124, 18], [142, 124, 18], [66, 146, 16], [134, 146, 16],
      ].map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </>
  ),
  short: <path d="M60,100 Q52,44 100,42 Q148,44 140,100 Q140,72 100,66 Q60,72 60,100 Z" />,
}

const BANGS: Record<Bangs, ReactElement> = {
  soft: <path d="M60,86 Q64,50 100,50 Q136,50 140,86 Q128,72 116,76 Q108,62 98,74 Q84,64 72,78 Q66,80 60,86 Z" />,
  side: <path d="M60,92 Q58,48 108,48 Q144,52 142,90 Q132,70 112,68 Q86,70 60,92 Z" />,
  spiky: <path d="M60,88 L62,56 L76,66 L84,44 L98,60 L112,42 L120,62 L136,52 L140,88 Q122,72 100,72 Q78,72 60,88 Z" />,
  none: (
    <>
      <circle cx="80" cy="58" r="13" />
      <circle cx="100" cy="53" r="14" />
      <circle cx="120" cy="58" r="13" />
    </>
  ),
}

export function Star({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`)
  }
  return <polygon points={pts.join(' ')} fill={fill} />
}

function Accessory({ type, color }: { type: AccessoryType; color: string }) {
  switch (type) {
    case 'crown':
      return (
        <g>
          <path d="M82,50 L86,32 L95,44 L100,28 L105,44 L114,32 L118,50 Z" fill={color} stroke="#b8860b" strokeWidth="1.5" />
          <circle cx="100" cy="42" r="3" fill="#ff4fb8" />
        </g>
      )
    case 'star':
      return <Star cx={134} cy={60} r={11} fill={color} />
    case 'headphones':
      return (
        <g>
          <path d="M56,94 Q56,26 100,26 Q144,26 144,94" fill="none" stroke="#1d1433" strokeWidth="6" />
          <rect x="48" y="82" width="15" height="26" rx="7" fill={color} stroke="#1d1433" strokeWidth="2" />
          <rect x="137" y="82" width="15" height="26" rx="7" fill={color} stroke="#1d1433" strokeWidth="2" />
        </g>
      )
    case 'bow':
      return (
        <g>
          <path d="M130,54 L112,42 L114,66 Z" fill={color} />
          <path d="M130,54 L148,42 L146,66 Z" fill={color} />
          <circle cx="130" cy="54" r="5" fill="#fff" opacity="0.9" />
        </g>
      )
    case 'visor':
      return <rect x="62" y="62" width="76" height="9" rx="4.5" fill={color} opacity="0.85" />
    case 'earring':
      return (
        <g>
          <circle cx="63" cy="116" r="3" fill={color} />
          <Star cx={63} cy={126} r={5} fill={color} />
        </g>
      )
    default:
      return null
  }
}

interface Props {
  look: Look
  size?: number
  aura?: boolean
  className?: string
  title?: string
  /** 'full' = corpo inteiro; 'bust' = só cabeça e ombros (cartas, avatares). */
  crop?: 'full' | 'bust'
}

export default function Character({ look, size = 200, aura = true, className = '', title, crop = 'full' }: Props) {
  const uid = useId().replace(/:/g, '')
  const g = (name: string) => `${name}-${uid}`
  const L = look
  const isDress = L.outfit === 'dress'

  return (
    <svg
      className={`character ${className}`}
      viewBox={crop === 'bust' ? '30 18 140 140' : '0 0 200 300'}
      width={size}
      height={crop === 'bust' ? size : size * 1.5}
      role="img"
      aria-label={title}
    >
      <defs>
        <radialGradient id={g('aura')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={L.aura} stopOpacity="0.7" />
          <stop offset="100%" stopColor={L.aura} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('hair')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={L.hair} />
          <stop offset="100%" stopColor={L.hairShade} />
        </linearGradient>
        <linearGradient id={g('main')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={L.main} />
          <stop offset="100%" stopColor={L.main} stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={g('iris')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1433" />
          <stop offset="55%" stopColor={L.eyes} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {aura && <circle cx="100" cy="150" r="110" fill={`url(#${g('aura')})`} />}

      {/* cabelo de trás */}
      <g fill={`url(#${g('hair')})`}>{HAIR_BACK[L.hairStyle]}</g>

      {/* pernas e roupa */}
      {isDress ? (
        <g>
          <rect x="80" y="248" width="12" height="34" rx="5" fill={L.skin} />
          <rect x="108" y="248" width="12" height="34" rx="5" fill={L.skin} />
          <rect x="75" y="274" width="21" height="18" rx="7" fill={L.accent} stroke="#1d1433" strokeWidth="1.2" />
          <rect x="104" y="274" width="21" height="18" rx="7" fill={L.accent} stroke="#1d1433" strokeWidth="1.2" />
          {/* braços */}
          <path d="M74,152 Q58,174 62,204" stroke={L.skin} strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M126,152 Q142,174 138,204" stroke={L.skin} strokeWidth="11" strokeLinecap="round" fill="none" />
          {/* saia */}
          <path d="M66,198 L134,198 L158,252 Q100,268 42,252 Z" fill={`url(#${g('main')})`} />
          <path d="M80,200 L70,256 M100,200 L100,262 M120,200 L130,256" stroke={L.accent} strokeWidth="2" opacity="0.6" />
          {/* corpete */}
          <path d="M74,146 Q100,138 126,146 L132,198 L68,198 Z" fill={L.main} />
          <rect x="66" y="192" width="68" height="9" rx="4" fill={L.accent} />
          <Star cx={100} cy={170} r={9} fill={L.accent} />
          {/* ombros */}
          <circle cx="74" cy="150" r="10" fill={L.accent} opacity="0.9" />
          <circle cx="126" cy="150" r="10" fill={L.accent} opacity="0.9" />
        </g>
      ) : (
        <g>
          <path d="M76,236 H98 L96,284 H78 Z" fill="#1a1530" />
          <path d="M102,236 H124 L122,284 H104 Z" fill="#1a1530" />
          <rect x="72" y="280" width="26" height="12" rx="6" fill="#f0eeff" stroke="#1d1433" strokeWidth="1.2" />
          <rect x="102" y="280" width="26" height="12" rx="6" fill="#f0eeff" stroke="#1d1433" strokeWidth="1.2" />
          <path d="M88,146 L112,146 L110,236 L90,236 Z" fill="#f4f0ff" />
          <path d="M64,150 Q80,140 92,146 L98,240 L60,240 Z" fill={`url(#${g('main')})`} />
          <path d="M136,150 Q120,140 108,146 L102,240 L140,240 Z" fill={`url(#${g('main')})`} />
          <path d="M92,146 L98,204 M108,146 L102,204" stroke={L.accent} strokeWidth="3" />
          <path d="M66,154 Q52,186 58,222" stroke={L.main} strokeWidth="17" strokeLinecap="round" fill="none" />
          <path d="M134,154 Q148,186 142,222" stroke={L.main} strokeWidth="17" strokeLinecap="round" fill="none" />
          <circle cx="58" cy="228" r="7" fill={L.skin} />
          <circle cx="142" cy="228" r="7" fill={L.skin} />
          <Star cx={100} cy={214} r={6} fill={L.accent} />
        </g>
      )}

      {isDress && (
        <>
          <circle cx="62" cy="208" r="6.5" fill={L.skin} />
          <circle cx="138" cy="208" r="6.5" fill={L.skin} />
        </>
      )}

      {/* pescoço e cabeça */}
      <rect x="92" y="124" width="16" height="24" rx="6" fill={L.skin} />
      <ellipse cx="100" cy="92" rx="38" ry="41" fill={L.skin} />

      {/* rosto */}
      <g>
        {[85, 115].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="99" rx="7.5" ry="9.5" fill={`url(#${g('iris')})`} />
            <ellipse cx={x} cy="100" rx="3.4" ry="4.8" fill="#1d1433" />
            <circle cx={x - 2.5} cy="95" r="2.8" fill="#fff" />
            <circle cx={x + 2.2} cy="103" r="1.3" fill="#fff" />
          </g>
        ))}
        <path
          d={isDress ? 'M76,92 Q85,86 94,92 M106,92 Q115,86 124,92' : 'M77,92 Q85,88 93,91 M107,91 Q115,88 123,92'}
          stroke="#1d1433"
          strokeWidth={isDress ? 2.6 : 2}
          fill="none"
          strokeLinecap="round"
        />
        <path d="M78,82 Q85,79 91,81 M109,81 Q115,79 122,82" stroke={L.hairShade} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M99,108 q1.5,3 3.5,1.8" stroke="#c98b74" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M93,115 Q100,122 107,115" stroke="#a0405a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="76" cy="111" rx="7" ry="4" fill="#ff7fa8" opacity="0.4" />
        <ellipse cx="124" cy="111" rx="7" ry="4" fill="#ff7fa8" opacity="0.4" />
      </g>

      {/* franja */}
      <g fill={`url(#${g('hair')})`}>{BANGS[L.bangs]}</g>
      <path d="M78,60 Q92,52 104,56" stroke="#fff" strokeWidth="2.5" opacity="0.35" fill="none" strokeLinecap="round" />

      <Accessory type={L.accessory} color={L.accent === '#ffffff' ? '#ffd166' : L.accent} />
    </svg>
  )
}
