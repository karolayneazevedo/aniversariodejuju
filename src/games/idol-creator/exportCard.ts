import { toPng } from 'html-to-image'

// Exportação do card para PNG (tudo local, nada é enviado para a internet).
// 1ª tentativa embute as fontes web; se falhar (rede/CORS), tenta de novo sem elas
// — o card usa fontes de reserva e continua bonito. Se ainda falhar, lança erro
// para a tela avisar a criança.

export async function cardToPng(node: HTMLElement): Promise<string> {
  const base = { pixelRatio: 2, cacheBust: true }
  try {
    return await toPng(node, base)
  } catch {
    return await toPng(node, { ...base, skipFonts: true })
  }
}

export function downloadDataUrl(dataUrl: string, fileName: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = fileName
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export async function dataUrlToFile(dataUrl: string, fileName: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob()
  return new File([blob], fileName, { type: 'image/png' })
}

/** true quando o navegador sabe compartilhar arquivos de imagem (celulares, geralmente). */
export function canShareFiles(): boolean {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function' || typeof File === 'undefined') return false
    return navigator.canShare({ files: [new File([new Blob(['x'])], 'teste.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

/** Compartilha só por ação explícita da criança. Retorna false se ela cancelou. */
export async function shareFile(file: File, title: string): Promise<boolean> {
  try {
    await navigator.share({ files: [file], title })
    return true
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false
    throw e
  }
}
