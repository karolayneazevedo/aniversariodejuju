#!/usr/bin/env node
/**
 * Importa artes geradas (PNG grandes do ChatGPT) para o jogo, otimizadas para celular.
 *
 *   pnpm art <arquivo-ou-pasta> <tipo> [nome]
 *
 * tipos:
 *   card        → src/assets/cards/<nome>.webp        600×800 (3:4), recorte central
 *   character   → src/assets/characters/<nome>.webp   altura máx. 1200, mantém transparência
 *   background  → src/assets/backgrounds/<nome>.webp  largura máx. 1920
 *   element     → src/assets/elements/<nome>.webp     cabe em 512×512
 *   creature    → src/assets/creatures/<nome>.webp    cabe em 768×768
 *   chibi       → src/assets/cards/<nome>.webp        carta 600×800: tira o fundo branco ou xadrez (ou usa a
 *                 transparência do PNG, se já vier recortado) e põe a
 *                 figura de corpo inteiro sobre o degradê roxo das cartas (ver tools/chibi-card.mjs).
 *                 Se o nome for de um personagem (rumi, zoey…), também salva o recorte transparente em
 *                 src/assets/characters/<nome>.webp, que substitui o desenho vetorial nas páginas e nos jogos.
 *                 Opção --buracos: também apaga áreas brancas fechadas (vão entre braço e rosto).
 *                 Não use --buracos se a roupa tiver partes brancas.
 *                 Opção --xadrez: força o modo xadrez quando o xadrez do fundo é fraco e não é detectado.
 *                 Opção --adesivo: borda branca em volta (desenhos com traço escuro que somem no roxo).
 *
 * Com uma PASTA, cada arquivo vira <nome-do-arquivo-sem-extensão>.webp (os nomes devem ser os ids do jogo,
 * ex.: rumi.png, zoey.png, gem.png, back.png).
 */
import sharp from 'sharp'
import { readdir, stat, mkdir } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'

import { chibiCard } from './chibi-card.mjs'

const args = process.argv.slice(2)
const holes = args.includes('--buracos')
const sticker = args.includes('--adesivo')
const checker = args.includes('--xadrez')
const [input, type, name] = args.filter((a) => !a.startsWith('--'))
const SPEC = {
  card: { dir: 'src/assets/cards', apply: (s) => s.resize(600, 800, { fit: 'cover', position: 'attention' }) },
  character: { dir: 'src/assets/characters', apply: (s) => s.resize({ height: 1200, withoutEnlargement: true }) },
  background: { dir: 'src/assets/backgrounds', apply: (s) => s.resize(1920, 1920, { fit: 'inside', withoutEnlargement: true }) },
  element: { dir: 'src/assets/elements', apply: (s) => s.resize(512, 512, { fit: 'inside', withoutEnlargement: true }) },
  creature: { dir: 'src/assets/creatures', apply: (s) => s.resize(768, 768, { fit: 'inside', withoutEnlargement: true }) },
  chibi: { dir: 'src/assets/cards' },
}
if (!input || !SPEC[type]) {
  console.error('uso: pnpm art <arquivo-ou-pasta> <card|character|background|element|creature|chibi> [nome] [--buracos] [--adesivo] [--xadrez]')
  process.exit(1)
}
// Cartas numeradas (01.png … 20.png) do pedido ao GPT → ids usados pelo jogo
const CARD_NUMBERS = ['rumi', 'zoey', 'mira', 'iris', 'jinu', 'abby', 'mystery', 'baby', 'romance',
  'gem', 'moon', 'mic', 'crown', 'heart', 'note', 'fan', 'bolt', 'mask', 'spirit', 'back']
const CHARACTER_IDS = CARD_NUMBERS.slice(0, 9)
const slugRaw = (f) => basename(f, extname(f)).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')

const slug = (f) => {
  const s = slugRaw(f)
  const n = Number(s)
  if (type === 'chibi') return s.replace(/-chibi$/, '')
  return type === 'card' && Number.isInteger(n) && n >= 1 && n <= CARD_NUMBERS.length ? CARD_NUMBERS[n - 1] : s
}

const src = resolve(input)
const files = (await stat(src)).isDirectory()
  ? (await readdir(src)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).map((f) => join(src, f))
  : [src]
await mkdir(SPEC[type].dir, { recursive: true })
for (const file of files) {
  const out = join(SPEC[type].dir, `${files.length === 1 && name ? name : slug(file)}.webp`)
  if (type === 'chibi') {
    // personagens também ganham o recorte transparente em src/assets/characters (usado nos outros jogos)
    const id = basename(out, '.webp')
    const cutoutOut = CHARACTER_IDS.includes(id) ? join('src/assets/characters', `${id}.webp`) : undefined
    if (cutoutOut) await mkdir('src/assets/characters', { recursive: true })
    const { fundo, wide } = await chibiCard(file, out, { holes, sticker, checker, cutoutOut })
    console.log(`✓ ${basename(file)} → ${out}${cutoutOut ? ` + ${cutoutOut}` : ''} (fundo ${fundo}${wide ? ', grupo' : ''})`)
    continue
  }
  const info = await SPEC[type].apply(sharp(file)).webp({ quality: 82 }).toFile(out)
  console.log(`✓ ${basename(file)} → ${out} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`)
}
