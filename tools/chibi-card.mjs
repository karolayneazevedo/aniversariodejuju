/**
 * Monta uma carta da Memória (600×800) a partir de uma ilustração de corpo inteiro com fundo claro
 * (branco liso ou o "xadrez de transparência" que o gerador às vezes desenha na imagem).
 *
 * 0. PNG já recortado (cantos transparentes): usa a transparência dele, brilhos inclusos.
 * 1. Recorta o fundo: flood fill a partir das bordas sobre pixels claros e sem cor.
 * 2. Se o fundo for xadrez: também apaga áreas de xadrez presas entre as figuras e restos soltos.
 * 3. Opcional `holes`: apaga áreas brancas fechadas grandes (ex.: vão entre braço e rosto).
 *    Não use em personagens com roupa branca: a roupa seria apagada.
 * Opcional `dark` (--escuro): fundo ESCURO com brilho em degradê. Escorre das bordas enquanto a cor
 *    muda suavemente (≤ DARK_STEP por pixel): o fundo e o halo são lisos, a personagem tem contorno.
 * 4. Opcional `sticker`: borda branca de adesivo em volta (para desenhos de traço escuro).
 * 5. Centraliza a figura sobre o degradê roxo com brilhos usado em todas as cartas.
 */
import sharp from 'sharp'

const CARD_W = 600
const CARD_H = 800
/** passo máximo de cor entre vizinhos no modo escuro (5+ já come mechas de cabelo escuro) */
const DARK_STEP = 3

/** Percorre o componente conectado (4 vizinhos) que começa em `start` e satisfaz `inside`. */
function component(start, W, H, inside, visited) {
  const comp = []
  const stack = [start]
  visited[start] = 1
  while (stack.length) {
    const p = stack.pop()
    comp.push(p)
    const x = p % W
    const y = (p / W) | 0
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
      if (q >= 0 && !visited[q] && inside(q)) {
        visited[q] = 1
        stack.push(q)
      }
    }
  }
  return comp
}

/** true se a imagem já vem recortada (cantos transparentes). */
async function alreadyTransparent(input) {
  const { data, info } = await sharp(input).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  return [0, W - 1, (H - 1) * W, H * W - 1].every((p) => data[p] < 10)
}

/** Figura recortada (PNG transparente e aparado) + tipo de fundo encontrado. */
export async function cutFigure(input, { holes = false, checker = false, dark = false } = {}) {
  if (await alreadyTransparent(input)) return { figure: await sharp(input).trim().png().toBuffer(), fundo: 'transparente' }
  if (dark) return { figure: await removeDarkBackground(input), fundo: 'escuro' }
  const cut = await removeBackground(input, holes, checker)
  return { figure: cut.png, fundo: cut.checker ? 'xadrez' : 'branco' }
}

export async function chibiCard(input, out, { holes = false, sticker = false, checker = false, dark = false, cutoutOut } = {}) {
  const { figure, fundo } = await cutFigure(input, { holes, checker, dark })
  const wide = await placeOnCard(figure, out, sticker)
  // recorte transparente do personagem, usado fora da Memória (páginas e outros jogos)
  if (cutoutOut) await sharp(figure).resize({ height: 900, withoutEnlargement: true }).webp({ quality: 85 }).toFile(cutoutOut)
  return { fundo, wide }
}

/** Recorta o fundo claro (branco ou xadrez) e devolve o PNG com transparência, já aparado. */
async function removeBackground(input, holes, forceChecker = false) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  const N = W * H
  const minC = (p) => Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2])
  const chroma = (p) => Math.max(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]) - minC(p)

  // fundo em xadrez? (muitos pixels cinza-claros na borda)
  const border = []
  for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x)
  for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1)
  const grayBorder = border.filter((p) => minC(p) > 190 && minC(p) < 222 && chroma(p) < 25).length
  const checker = forceChecker || grayBorder > border.length * 0.2
  const bgMin = checker ? 195 : 225
  const isLight = (p) => minC(p) > bgMin && chroma(p) < 25

  const bg = new Uint8Array(N)
  for (const s of border) if (!bg[s] && isLight(s)) for (const p of component(s, W, H, isLight, bg)) bg[p] = 1

  if (checker || holes) {
    const seen = new Uint8Array(N)
    for (let s = 0; s < N; s++) {
      if (bg[s] || seen[s] || !isLight(s)) continue
      const comp = component(s, W, H, (q) => !bg[q] && isLight(q), seen)
      // xadrez = mistura de duas tonalidades claras (escura: < 222 no xadrez comum, < 246 no xadrez fraco)
      const dark = comp.filter((p) => minC(p) < (forceChecker ? 246 : 222)).length / comp.length
      const isChecker = forceChecker ? dark > 0.25 && dark < 0.75 : dark > 0.2
      if (comp.length > 1500 && (checker ? isChecker : true)) for (const p of comp) bg[p] = 1
    }
  }
  if (checker) {
    const seen = new Uint8Array(N)
    for (let s = 0; s < N; s++) {
      if (bg[s] || seen[s]) continue
      const comp = component(s, W, H, (q) => !bg[q], seen)
      if (comp.length < 4000) for (const p of comp) bg[p] = 1
    }
  }

  const rgba = Buffer.alloc(N * 4)
  for (let p = 0; p < N; p++) {
    rgba[p * 4] = data[p * 3]
    rgba[p * 4 + 1] = data[p * 3 + 1]
    rgba[p * 4 + 2] = data[p * 3 + 2]
    rgba[p * 4 + 3] = bg[p] ? 0 : 255
  }
  const raw = { raw: { width: W, height: H, channels: 4 } }
  const alpha = await sharp(rgba, raw).extractChannel(3).blur(1.2).raw().toBuffer() // borda suave
  for (let p = 0; p < N; p++) rgba[p * 4 + 3] = alpha[p]
  return { png: await sharp(rgba, raw).trim().png().toBuffer(), checker }
}

/** Fundo escuro com brilho: flood fill das bordas por pixels de cor parecida com o vizinho. */
async function removeDarkBackground(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  const N = W * H
  const diff = (a, b) => Math.max(Math.abs(data[a * 3] - data[b * 3]), Math.abs(data[a * 3 + 1] - data[b * 3 + 1]), Math.abs(data[a * 3 + 2] - data[b * 3 + 2]))
  const bg = new Uint8Array(N)
  const stack = []
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x)
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1)
  for (const s of stack) bg[s] = 1
  while (stack.length) {
    const p = stack.pop()
    const x = p % W
    const y = (p / W) | 0
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
      if (q >= 0 && !bg[q] && diff(p, q) <= DARK_STEP) { bg[q] = 1; stack.push(q) }
    }
  }
  const rgba = Buffer.alloc(N * 4)
  for (let p = 0; p < N; p++) {
    rgba[p * 4] = data[p * 3]
    rgba[p * 4 + 1] = data[p * 3 + 1]
    rgba[p * 4 + 2] = data[p * 3 + 2]
    rgba[p * 4 + 3] = bg[p] ? 0 : 255
  }
  const raw = { raw: { width: W, height: H, channels: 4 } }
  const alpha = await sharp(rgba, raw).extractChannel(3).blur(1.2).raw().toBuffer()
  for (let p = 0; p < N; p++) rgba[p * 4 + 3] = alpha[p]
  return sharp(rgba, raw).trim().png().toBuffer()
}

/** Borda branca de adesivo em volta da figura: destaca traços escuros sobre o fundo roxo. */
async function addSticker(png, radius = 14) {
  const { width: W, height: H } = await sharp(png).metadata()
  const padded = await sharp(png).extend({ top: radius * 3, bottom: radius * 3, left: radius * 3, right: radius * 3, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  const w = W + radius * 6
  const h = H + radius * 6
  // dilata o alfa: desfoca e corta num limiar baixo (em JS: o sharp aplicaria o threshold antes do blur)
  const blurred = await sharp(padded).extractChannel(3).blur(radius).raw().toBuffer()
  const alpha = Buffer.alloc(w * h)
  for (let i = 0; i < alpha.length; i++) alpha[i] = Math.min(255, Math.max(0, (blurred[i] - 2) * 40)) // borda levemente suave
  const white = await sharp({ create: { width: w, height: h, channels: 3, background: '#ffffff' } }).joinChannel(alpha, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer()
  return sharp(white).composite([{ input: padded }]).png().toBuffer()
}

async function placeOnCard(cut, out, sticker = false) {
  if (sticker) cut = await addSticker(await sharp(cut).resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).png().toBuffer())
  // figura alta (1 personagem): encosta embaixo; figura larga (grupo): ocupa a largura e fica centralizada
  const meta = await sharp(cut).metadata()
  const wide = meta.width / meta.height > 0.9
  const fig = await sharp(cut).resize(wide ? 590 : 520, 730, { fit: 'inside' }).png().toBuffer()
  const fm = await sharp(fig).metadata()
  const top = wide ? Math.round((CARD_H - fm.height) / 2 + 40) : CARD_H - fm.height - 30

  await sharp(Buffer.from(backgroundSvg()))
    .composite([{ input: fig, left: Math.round((CARD_W - fm.width) / 2), top }])
    .webp({ quality: 85 })
    .toFile(out)
  return wide
}

function backgroundSvg() {
  const sparkles = [[80, 110, 3], [510, 160, 2.5], [470, 90, 1.8], [120, 560, 2], [540, 520, 2.8], [60, 360, 1.6], [300, 60, 2.2], [500, 700, 1.8], [90, 720, 2.4]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/><circle cx="${x}" cy="${y}" r="${r * 4}" fill="#fff" opacity=".12"/>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b3d"/><stop offset="1" stop-color="#7a3cd6"/></linearGradient>
<radialGradient id="h" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#ffb9f0" stop-opacity=".45"/><stop offset="1" stop-color="#ffb9f0" stop-opacity="0"/></radialGradient></defs>
<rect width="${CARD_W}" height="${CARD_H}" fill="url(#g)"/><ellipse cx="300" cy="440" rx="300" ry="340" fill="url(#h)"/>${sparkles}</svg>`
}
