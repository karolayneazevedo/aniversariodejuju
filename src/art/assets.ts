/**
 * Manifesto de artes finais.
 * Qualquer arquivo salvo em src/assets/<pasta>/<id>.webp|png|jpg entra automaticamente no build
 * (com hash para cache). Se o arquivo não existir, os componentes usam o placeholder vetorial.
 * Para importar artes do ChatGPT já otimizadas: `pnpm art <arquivo> <card|character|background> <id>`.
 */
const pick = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]))

const cards = pick(import.meta.glob('../assets/cards/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))
const characters = pick(import.meta.glob('../assets/characters/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))
const backgrounds = pick(import.meta.glob('../assets/backgrounds/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))

const icons = pick(import.meta.glob('../assets/icons/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))
const titles = pick(import.meta.glob('../assets/titles/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))
const creatures = pick(import.meta.glob('../assets/creatures/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))

export const cardArt = (id: string): string | undefined => cards[id]
export const characterArt = (id: string): string | undefined => characters[id]
export const backgroundArt = (id: string): string | undefined => backgrounds[id]
/** Ícone redondo do portal do jogo (src/assets/icons/<id-do-jogo>.webp). */
export const iconArt = (gameId: string): string | undefined => icons[gameId]
/** Letreiro ilustrado do jogo (src/assets/titles/<id-do-jogo>.webp), usado na abertura no lugar de ícone + nome. */
export const titleArt = (gameId: string): string | undefined => titles[gameId]
/** Criatura da Arena (src/assets/creatures/<id>.webp: sombrinha, estatico, desafinado, ecoador, golem, rei). */
export const creatureArt = (id: string): string | undefined => creatures[id]
