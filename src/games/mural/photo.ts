/**
 * Reduz a foto no próprio celular antes de enviar: lado maior até 1080 px, JPEG ~80%.
 * Abre a imagem por dois caminhos, porque cada navegador falha num jeito diferente:
 * 1) createImageBitmap (rápido; alguns Safari recusam opções ou certos formatos);
 * 2) <img> com URL temporária (funciona no Safari/iPhone, inclusive com HEIC convertido pelo sistema).
 */
type Drawable = { source: CanvasImageSource; width: number; height: number; done: () => void }

async function viaBitmap(file: File): Promise<Drawable> {
  const bmp = await createImageBitmap(file)
  return { source: bmp, width: bmp.width, height: bmp.height, done: () => bmp.close() }
}

function viaImg(file: File): Promise<Drawable> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) })
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('formato de imagem não suportado neste navegador')) }
    img.src = url
  })
}

export async function shrinkPhoto(file: File, maxSide = 1080, quality = 0.8): Promise<string> {
  let pic: Drawable
  try {
    pic = await viaBitmap(file)
  } catch {
    pic = await viaImg(file)
  }
  try {
    if (!pic.width || !pic.height) throw new Error('a foto veio vazia')
    const scale = Math.min(1, maxSide / Math.max(pic.width, pic.height))
    const w = Math.max(1, Math.round(pic.width * scale))
    const h = Math.max(1, Math.round(pic.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('o navegador não deixou preparar a foto')
    ctx.fillStyle = '#fff' // PNG com transparência vira fundo branco no JPEG
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(pic.source, 0, 0, w, h)
    let q = quality
    let url = canvas.toDataURL('image/jpeg', q)
    // garante que cabe no limite do banco (~900 KB de texto)
    while (url.length > 850_000 && q > 0.4) {
      q -= 0.1
      url = canvas.toDataURL('image/jpeg', q)
    }
    if (!url.startsWith('data:image/jpeg')) throw new Error('o navegador não conseguiu gerar a foto')
    return url
  } finally {
    pic.done()
  }
}
