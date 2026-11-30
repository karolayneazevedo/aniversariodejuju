import type { CSSProperties } from 'react'
import Character from './Character'
import { characterArt } from './assets'
import type { CharacterData } from '../data/characters'

interface Props {
  character: CharacterData
  size?: number
  crop?: 'full' | 'bust'
  aura?: boolean
  title?: string
  className?: string
}

/**
 * Personagem com a arte final (chibi em src/assets/characters/<id>.webp) quando ela existe;
 * senão, o desenho vetorial. Mesmo tamanho do vetorial: `size` de largura,
 * altura 1,5 × size no corpo inteiro e quadrado no busto.
 */
export default function CharacterArt({ character, size = 200, crop = 'full', aura = true, title, className = '' }: Props) {
  const art = characterArt(character.id)
  if (!art) return <Character look={character.look} size={size} crop={crop} aura={aura} title={title} className={className} />
  const style = {
    width: size,
    height: crop === 'bust' ? size : size * 1.5,
    '--char-aura': aura ? character.look.aura : 'transparent',
  } as CSSProperties
  return (
    <span className={`char-art char-art--${crop} ${className}`} style={style} role="img" aria-label={title ?? character.name}>
      <img src={art} alt="" draggable={false} decoding="async" />
    </span>
  )
}
