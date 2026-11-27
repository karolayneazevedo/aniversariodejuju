import { useId, type ReactElement } from 'react'
import Character, { Star } from '../../art/Character'
import {
  ACCENT_COLORS, MAIN_COLORS, POWERS, SKINS, colorOf, optionById, toLook,
  type BackgroundId, type IdolChoices, type KindId, type MicId, type PoseId, type PowerId, type ShoesId,
} from './engine'

// Palco vetorial em camadas (viewBox comum 240×320):
// fundo → efeito de poder (atrás) → [pose: asas/capa/orelhas → Character → faixa/calçados/microfone] → brilhos (frente).
// O Character ocupa 200×300 e é posicionado em (20, 8); todas as camadas extras usam
// as mesmas coordenadas dele, então alinham em qualquer combinação.

const OX = 20
const OY = 8
/** ponto de apoio dos pés, usado como centro das poses */
const FEET = { x: 100, y: 292 }

const POSE_TRANSFORM: Record<PoseId, string> = {
  classica: '',
  charme: `rotate(-6 ${FEET.x} ${FEET.y})`,
  pulo: 'translate(0 -16)',
  virada: 'translate(200 0) scale(-1 1)',
  estrela: `rotate(6 ${FEET.x} ${FEET.y}) translate(0 -4)`,
}

function heart(cx: number, cy: number, s: number) {
  return `M${cx},${cy + s * 0.9} C${cx - s * 1.4},${cy} ${cx - s * 0.9},${cy - s} ${cx},${cy - s * 0.35} C${cx + s * 0.9},${cy - s} ${cx + s * 1.4},${cy} ${cx},${cy + s * 0.9} Z`
}

/* ───────────── Fundo ───────────── */

function Background({ id, g }: { id: BackgroundId; g: (n: string) => string }) {
  switch (id) {
    case 'camarim':
      return (
        <g>
          <defs>
            <linearGradient id={g('bg')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffb9dc" /><stop offset="100%" stopColor="#7138C8" />
            </linearGradient>
          </defs>
          <rect width="240" height="320" fill={`url(#${g('bg')})`} />
          <rect x="34" y="26" width="172" height="150" rx="16" fill="#fff4fb" opacity="0.35" stroke="#FFD66B" strokeWidth="4" />
          {Array.from({ length: 7 }, (_, i) => <circle key={`t${i}`} cx={46 + i * 24.7} cy="26" r="5" fill="#fff7c2" />)}
          {Array.from({ length: 5 }, (_, i) => <circle key={`l${i}`} cx="34" cy={50 + i * 26} r="5" fill="#fff7c2" />)}
          {Array.from({ length: 5 }, (_, i) => <circle key={`r${i}`} cx="206" cy={50 + i * 26} r="5" fill="#fff7c2" />)}
          <rect x="0" y="262" width="240" height="58" fill="#4a1a8f" />
          <rect x="0" y="262" width="240" height="6" fill="#FFD66B" opacity="0.8" />
        </g>
      )
    case 'palco':
      return (
        <g>
          <defs>
            <linearGradient id={g('bg')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12062e" /><stop offset="100%" stopColor="#4a1a8f" />
            </linearGradient>
            <linearGradient id={g('spot')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7ff" stopOpacity="0.7" /><stop offset="100%" stopColor="#fff7ff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="240" height="320" fill={`url(#${g('bg')})`} />
          <polygon points="30,0 50,0 150,320 40,320" fill={`url(#${g('spot')})`} />
          <polygon points="190,0 210,0 200,320 90,320" fill={`url(#${g('spot')})`} />
          <ellipse cx="120" cy="300" rx="130" ry="30" fill="#F45BB5" opacity="0.45" />
          <ellipse cx="120" cy="300" rx="100" ry="18" fill="#54DFF0" opacity="0.35" />
        </g>
      )
    case 'cidade':
      return (
        <g>
          <defs>
            <linearGradient id={g('bg')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0a0322" /><stop offset="100%" stopColor="#4A7DFF" />
            </linearGradient>
          </defs>
          <rect width="240" height="320" fill={`url(#${g('bg')})`} />
          <circle cx="190" cy="50" r="22" fill="#fff4c8" />
          {[[0, 170, 36], [34, 140, 30], [62, 190, 40], [100, 120, 34], [132, 165, 38], [168, 135, 32], [198, 180, 42]].map(([x, y, w]) => (
            <g key={x}>
              <rect x={x} y={y} width={w} height={320 - y} fill="#1b0a45" />
              {Array.from({ length: 4 }, (_, i) => (
                <rect key={i} x={x + 6 + (i % 2) * (w / 2 - 2)} y={y + 10 + Math.floor(i / 2) * 22} width="7" height="9" fill={i % 3 ? '#FFD66B' : '#F45BB5'} opacity="0.85" />
              ))}
            </g>
          ))}
          <rect x="0" y="280" width="240" height="40" fill="#21113F" />
        </g>
      )
    case 'veu':
      return (
        <g>
          <defs>
            <linearGradient id={g('bg')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#21113F" /><stop offset="100%" stopColor="#7138C8" />
            </linearGradient>
          </defs>
          <rect width="240" height="320" fill={`url(#${g('bg')})`} />
          {['#FFD66B', '#F45BB5', '#54DFF0', '#5FF5C8'].map((c, i) => (
            <path key={c} d={`M-10,${60 + i * 26} Q60,${20 + i * 26} 120,${70 + i * 26} T250,${50 + i * 26}`} stroke={c} strokeWidth="14" fill="none" opacity="0.55" strokeLinecap="round" />
          ))}
          <ellipse cx="120" cy="304" rx="120" ry="20" fill="#FFD66B" opacity="0.3" />
        </g>
      )
    case 'eclipse':
      return (
        <g>
          <rect width="240" height="320" fill="#140828" />
          <circle cx="120" cy="96" r="70" fill="#9B5CFF" opacity="0.25" />
          <circle cx="120" cy="96" r="54" fill="#ffe7a8" />
          <circle cx="138" cy="86" r="52" fill="#140828" />
          <path d="M0,270 L30,240 L60,262 L96,226 L130,258 L168,230 L204,256 L240,236 V320 H0 Z" fill="#2a1250" />
        </g>
      )
    case 'galaxia':
      return (
        <g>
          <defs>
            <radialGradient id={g('bg')} cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#4A7DFF" /><stop offset="60%" stopColor="#21113F" /><stop offset="100%" stopColor="#0a0322" />
            </radialGradient>
          </defs>
          <rect width="240" height="320" fill={`url(#${g('bg')})`} />
          {[[20, 30], [60, 80], [200, 40], [220, 140], [30, 200], [180, 230], [110, 20], [90, 150], [150, 110]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#fff" />
          ))}
          <circle cx="196" cy="74" r="20" fill="#F45BB5" />
          <ellipse cx="196" cy="74" rx="34" ry="8" fill="none" stroke="#FFD66B" strokeWidth="3" />
        </g>
      )
  }
}

/* ───────────── Poder mágico ───────────── */

const SPOTS: [number, number, number][] = [[26, 70, 1], [214, 84, 0.9], [18, 170, 0.8], [222, 186, 1.1], [36, 260, 0.9], [206, 268, 0.8], [120, 22, 0.8]]

function Particle({ power, x, y, s, color }: { power: PowerId; x: number; y: number; s: number; color: string }) {
  switch (power) {
    case 'estrelas':
      return <Star cx={x} cy={y} r={10 * s} fill={color} />
    case 'notas':
      return (
        <g fill={color} stroke={color}>
          <ellipse cx={x - 4 * s} cy={y + 8 * s} rx={5 * s} ry={4 * s} stroke="none" />
          <path d={`M${x},${y + 8 * s} V${y - 10 * s} L${x + 9 * s},${y - 6 * s}`} strokeWidth={2.5 * s} fill="none" />
        </g>
      )
    case 'escudo':
      return <polygon points={[0, 1, 2, 3, 4, 5].map((i) => `${x + 9 * s * Math.cos((Math.PI / 3) * i)},${y + 9 * s * Math.sin((Math.PI / 3) * i)}`).join(' ')} fill="none" stroke={color} strokeWidth={2.5} />
    case 'raios':
      return <path d={`M${x + 2 * s},${y - 12 * s} L${x - 6 * s},${y + 2 * s} H${x} L${x - 3 * s},${y + 12 * s} L${x + 7 * s},${y - 3 * s} H${x + 1 * s} Z`} fill={color} />
    case 'coracoes':
      return <path d={heart(x, y, 9 * s)} fill={color} />
    case 'lua':
      return (
        <g>
          <circle cx={x} cy={y} r={9 * s} fill={color} />
          <circle cx={x + 4 * s} cy={y - 3 * s} r={8 * s} fill="#ffffff" opacity="0.55" />
        </g>
      )
  }
}

function PowerBack({ power, g }: { power: PowerId; g: (n: string) => string }) {
  const color = optionById(POWERS, power).color ?? '#FFD66B'
  return (
    <g>
      <defs>
        <radialGradient id={g('aura')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.75" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="170" rx="118" ry="150" fill={`url(#${g('aura')})`} />
      {power === 'escudo' && (
        <ellipse cx="120" cy="164" rx="100" ry="140" fill="none" stroke={color} strokeWidth="4" strokeDasharray="14 8" opacity="0.8" />
      )}
      {power === 'notas' && (
        <path d="M0,240 Q60,200 120,240 T240,240" fill="none" stroke={color} strokeWidth="3" opacity="0.6" />
      )}
    </g>
  )
}

function PowerFront({ power }: { power: PowerId }) {
  const color = optionById(POWERS, power).color ?? '#FFD66B'
  return (
    <g opacity="0.95">
      {SPOTS.map(([x, y, s]) => <Particle key={`${x}-${y}`} power={power} x={x} y={y} s={s} color={color} />)}
    </g>
  )
}

/* ───────────── Camadas do personagem ───────────── */

function KindBack({ kind, hair }: { kind: KindId; hair: string }) {
  switch (kind) {
    case 'demonio':
      return (
        <g fill="#9B5CFF" stroke="#3a1d6e" strokeWidth="1.5">
          <path d="M70,58 Q60,30 72,16 Q74,36 86,50 Z" />
          <path d="M130,58 Q140,30 128,16 Q126,36 114,50 Z" />
        </g>
      )
    case 'gatinho':
      return (
        <g stroke="#1d1433" strokeWidth="1.2">
          <path d="M58,64 L68,18 L92,50 Z" fill={hair} />
          <path d="M142,64 L132,18 L108,50 Z" fill={hair} />
          <path d="M66,52 L70,30 L82,48 Z" fill="#ffb9dc" stroke="none" />
          <path d="M134,52 L130,30 L118,48 Z" fill="#ffb9dc" stroke="none" />
        </g>
      )
    case 'fada':
      return (
        <g fill="#c8f6ff" stroke="#54DFF0" strokeWidth="2" opacity="0.85">
          <ellipse cx="50" cy="156" rx="34" ry="20" transform="rotate(-28 50 156)" />
          <ellipse cx="56" cy="194" rx="22" ry="13" transform="rotate(24 56 194)" />
          <ellipse cx="150" cy="156" rx="34" ry="20" transform="rotate(28 150 156)" />
          <ellipse cx="144" cy="194" rx="22" ry="13" transform="rotate(-24 144 194)" />
        </g>
      )
    default:
      return null
  }
}

function KindFront({ kind }: { kind: KindId }) {
  switch (kind) {
    case 'lua':
      return (
        <g>
          <ellipse cx="100" cy="22" rx="28" ry="6" fill="none" stroke="#5FF5C8" strokeWidth="4" opacity="0.9" />
          <path d="M150,30 A10,10 0 1,0 158,46 A8,8 0 1,1 150,30 Z" fill="#fff4c8" />
        </g>
      )
    case 'cacadora':
      return <path d="M60,40 l3,-8 l3,8 l8,3 l-8,3 l-3,8 l-3,-8 l-8,-3 Z" fill="#fff" opacity="0.9" />
    default:
      return null
  }
}

function Cape({ color }: { color: string }) {
  return <path d="M72,146 L128,146 L156,270 Q100,282 44,270 Z" fill={color} opacity="0.9" stroke="#1d1433" strokeWidth="1" />
}

function Sash({ color }: { color: string }) {
  return (
    <g>
      <path d="M66,156 L78,148 L138,230 L126,238 Z" fill={color} stroke="#1d1433" strokeWidth="1" />
      <Star cx={102} cy={193} r={6} fill="#fff" />
    </g>
  )
}

function Shoes({ type, dress, accent }: { type: ShoesId; dress: boolean; accent: string }) {
  const feet = dress ? [85.5, 114.5] : [85, 115]
  return (
    <g stroke="#1d1433" strokeWidth="1.2">
      {feet.map((cx) => {
        switch (type) {
          case 'tenis':
            return (
              <g key={cx}>
                <rect x={cx - 13} y="279" width="26" height="14" rx="6" fill="#ffffff" />
                <rect x={cx - 13} y="289" width="26" height="4" rx="2" fill={accent} />
                <path d={`M${cx - 6},283 H${cx + 6}`} stroke={accent} strokeWidth="2" />
              </g>
            )
          case 'botas':
            return (
              <g key={cx}>
                <rect x={cx - 11} y="252" width="22" height="34" rx="5" fill={accent} />
                <rect x={cx - 13} y="280" width="26" height="13" rx="6" fill={accent} />
                <rect x={cx - 11} y="252" width="22" height="5" rx="2" fill="#ffffff" opacity="0.8" stroke="none" />
              </g>
            )
          case 'sapatilhas':
            return (
              <g key={cx}>
                <path d={`M${cx - 6},286 L${cx + 6},266 M${cx + 6},286 L${cx - 6},266`} stroke={accent} strokeWidth="2" />
                <ellipse cx={cx} cy="288" rx="12" ry="6" fill={accent} />
                <circle cx={cx} cy="284" r="2.4" fill="#fff" stroke="none" />
              </g>
            )
          case 'plataforma':
            return (
              <g key={cx}>
                <rect x={cx - 11} y="274" width="22" height="13" rx="5" fill={accent} />
                <rect x={cx - 13} y="285" width="26" height="10" rx="3" fill="#FFD66B" />
              </g>
            )
          case 'patins':
            return (
              <g key={cx}>
                <rect x={cx - 11} y="266" width="22" height="24" rx="6" fill="#ffffff" />
                <rect x={cx - 13} y="286" width="26" height="5" rx="2" fill={accent} />
                <circle cx={cx - 7} cy="295" r="3.6" fill={accent} />
                <circle cx={cx + 7} cy="295" r="3.6" fill={accent} />
              </g>
            )
        }
      })}
    </g>
  )
}

function Mic({ type, dress, skin, accent }: { type: MicId; dress: boolean; skin: string; accent: string }) {
  const hand = dress ? { x: 138, y: 208 } : { x: 142, y: 228 }
  if (type === 'headset') {
    return (
      <g>
        <path d="M63,104 Q70,124 90,120" fill="none" stroke="#1d1433" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="91" cy="120" r="3.5" fill={accent} stroke="#1d1433" strokeWidth="1" />
        <rect x="58" y="96" width="9" height="14" rx="4" fill={accent} stroke="#1d1433" strokeWidth="1" />
      </g>
    )
  }
  if (type === 'pedestal') {
    return (
      <g stroke="#1d1433" strokeWidth="1.2">
        <ellipse cx="172" cy="293" rx="16" ry="4" fill="#3a2a5e" />
        <rect x="170" y="146" width="4" height="146" fill="#cfc6ea" />
        <path d="M172,150 L156,136" stroke="#cfc6ea" strokeWidth="4" strokeLinecap="round" />
        <rect x="146" y="124" width="12" height="18" rx="6" fill={accent} transform="rotate(-40 152 133)" />
      </g>
    )
  }
  const top = hand.y - 30
  const head: Record<'mao' | 'estrela' | 'coracao', ReactElement> = {
    mao: (
      <g>
        <circle cx={hand.x} cy={top} r="8" fill="#cfc6ea" stroke="#1d1433" strokeWidth="1.2" />
        <path d={`M${hand.x - 7},${top - 3} H${hand.x + 7} M${hand.x - 7},${top + 2} H${hand.x + 7}`} stroke="#8a80aa" strokeWidth="1" />
      </g>
    ),
    estrela: <Star cx={hand.x} cy={top} r={11} fill="#FFD66B" />,
    coracao: <path d={heart(hand.x, top, 9)} fill="#F45BB5" stroke="#1d1433" strokeWidth="1" />,
  }
  return (
    <g>
      <rect x={hand.x - 3.5} y={top + 4} width="7" height="32" rx="3" fill={accent} stroke="#1d1433" strokeWidth="1.2" />
      {head[type]}
      <circle cx={hand.x} cy={hand.y} r="7" fill={skin} />
    </g>
  )
}

/* ───────────── Palco completo ───────────── */

interface Props {
  choices: IdolChoices
  className?: string
  title?: string
}

export default function IdolStage({ choices: c, className = '', title }: Props) {
  const uid = useId().replace(/:/g, '')
  const g = (n: string) => `idol-${n}-${uid}`
  const look = toLook(c)
  const dress = look.outfit === 'dress'
  const accent = colorOf(ACCENT_COLORS, c.accent)
  const main = colorOf(MAIN_COLORS, c.main)

  return (
    <svg className={`idol-stage ${className}`} viewBox="0 0 240 320" role="img" aria-label={title ?? 'Prévia do seu idol'} xmlns="http://www.w3.org/2000/svg">
      <Background id={c.background} g={g} />
      <PowerBack power={c.power} g={g} />
      <ellipse cx="120" cy="304" rx="54" ry="8" fill="#000" opacity={c.pose === 'pulo' ? 0.15 : 0.3} />
      <g transform={`translate(${OX} ${OY})`}>
        <g transform={POSE_TRANSFORM[c.pose]}>
          <KindBack kind={c.kind} hair={look.hair} />
          {c.outfit === 'vestido-capa' && <Cape color={accent} />}
          <Character look={look} size={200} aura={false} />
          {c.outfit === 'jaqueta-faixa' && <Sash color={accent === main ? '#ffffff' : accent} />}
          <Shoes type={c.shoes} dress={dress} accent={accent} />
          <KindFront kind={c.kind} />
          <Mic type={c.mic} dress={dress} skin={colorOf(SKINS, c.skin)} accent={accent} />
        </g>
      </g>
      <PowerFront power={c.power} />
    </svg>
  )
}
