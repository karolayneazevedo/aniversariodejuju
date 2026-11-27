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
 *
 * Com uma PASTA, cada arquivo vira <nome-do-arquivo-sem-extensão>.webp (os nomes devem ser os ids do jogo,
 * ex.: rumi.png, zoey.png, gem.png, back.png).
 */
import sharp from 'sharp'
import { readdir, stat, mkdir } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'

const [input, type, name] = process.argv.slice(2)
const SPEC = {
  card: { dir: 'src/assets/cards', apply: (s) => s.resize(600, 800, { fit: 'cover', position: 'attention' }) },
  character: { dir: 'src/assets/characters', apply: (s) => s.resize({ height: 1200, withoutEnlargement: true }) },
  background: { dir: 'src/assets/backgrounds', apply: (s) => s.resize({ width: 1920, withoutEnlargement: true }) },
}
if (!input || !SPEC[type]) {
  console.error('uso: pnpm art <arquivo-ou-pasta> <card|character|background> [nome]')
  process.exit(1)
}
// Cartas numeradas (01.png … 20.png) do pedido ao GPT → ids usados pelo jogo
const CARD_NUMBERS = ['rumi', 'zoey', 'mira', 'iris', 'jinu', 'abby', 'mystery', 'baby', 'romance',
  'gem', 'moon', 'mic', 'crown', 'heart', 'note', 'fan', 'bolt', 'mask', 'spirit', 'back']
const slugRaw = (f) => basename(f, extname(f)).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')

const slug = (f) => {
  const s = slugRaw(f)
  const n = Number(s)
  return type === 'card' && Number.isInteger(n) && n >= 1 && n <= CARD_NUMBERS.length ? CARD_NUMBERS[n - 1] : s
}

const src = resolve(input)
const files = (await stat(src)).isDirectory()
  ? (await readdir(src)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).map((f) => join(src, f))
  : [src]
await mkdir(SPEC[type].dir, { recursive: true })
for (const file of files) {
  const out = join(SPEC[type].dir, `${files.length === 1 && name ? name : slug(file)}.webp`)
  const info = await SPEC[type].apply(sharp(file)).webp({ quality: 82 }).toFile(out)
  console.log(`✓ ${basename(file)} → ${out} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`)
}
