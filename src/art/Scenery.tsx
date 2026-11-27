import { useLocation } from 'react-router-dom'
import { backgroundArt } from './assets'
// Fundo da Cidade Musical: céu estrelado, aurora e silhueta de prédios com janelas neon.
const BUILDINGS: [number, number, number][] = [
  [0, 120, 70], [64, 180, 60], [118, 140, 80], [192, 220, 54], [240, 160, 90],
  [324, 260, 70], [388, 190, 64], [446, 150, 96], [536, 230, 60], [590, 170, 80],
  [664, 280, 66], [724, 200, 74], [792, 150, 88], [874, 240, 62], [930, 180, 70],
]

export default function Scenery() {
  // fundo ilustrado do jogo aberto (src/assets/backgrounds/<slug>.webp), se existir
  const { pathname } = useLocation()
  const slug = pathname.match(/^\/jogos\/([^/]+)/)?.[1]
  const photo = slug ? backgroundArt(slug) : undefined
  if (photo) {
    return (
      <div className="scenery scenery--photo" aria-hidden="true">
        <img
          className="scenery__photo"
          src={photo}
          alt=""
          // imagem pequena: desfoca de leve (efeito de luzes) em vez de ficar pixelada esticada
          onLoad={(e) => e.currentTarget.classList.toggle('scenery__photo--soft', e.currentTarget.naturalWidth < 1200)}
        />
      </div>
    )
  }
  return (
    <div className="scenery" aria-hidden="true">
      <div className="scenery__stars" />
      <div className="scenery__aurora" />
      <svg className="scenery__city" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="bld" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a1660" />
            <stop offset="100%" stopColor="#0d0526" />
          </linearGradient>
        </defs>
        {BUILDINGS.map(([x, h, w], i) => (
          <g key={x}>
            <rect x={x} y={300 - h} width={w} height={h} fill="url(#bld)" />
            {Array.from({ length: Math.floor(h / 28) }).map((_, r) =>
              Array.from({ length: Math.floor(w / 18) }).map((__, c) =>
                (r * 7 + c * 3 + i) % 4 === 0 ? null : (
                  <rect
                    key={`${r}-${c}`}
                    x={x + 6 + c * 18}
                    y={300 - h + 12 + r * 28}
                    width="8"
                    height="12"
                    rx="2"
                    fill={['#ff4fb8', '#3fd4ff', '#ffd166', '#b07bff'][(r + c + i) % 4]}
                    opacity={0.35 + ((r + c) % 3) * 0.2}
                  />
                ),
              ),
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
