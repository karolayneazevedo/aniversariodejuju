/** Reduz a foto no próprio celular antes de enviar: lado maior até 1080 px, JPEG ~80%. */
export async function shrinkPhoto(file: File, maxSide = 1080, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('não deu para preparar a foto')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  let q = quality
  let url = canvas.toDataURL('image/jpeg', q)
  // garante que cabe no limite do banco (~900 KB de texto)
  while (url.length > 850_000 && q > 0.4) {
    q -= 0.1
    url = canvas.toDataURL('image/jpeg', q)
  }
  return url
}
