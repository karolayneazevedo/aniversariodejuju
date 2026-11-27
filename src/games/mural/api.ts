/**
 * Mural da Festa: acesso aos recados.
 * Com o Supabase configurado (src/systems/supabase.ts), fala com as funções de docs/supabase.sql.
 * Sem configuração, funciona em "modo demonstração", guardando tudo só neste aparelho.
 */
import { MURAL_DEMO_CODE } from './config'
import { isDemo, rpc as baseRpc, RpcError } from '../../systems/supabase'

export interface MuralPost {
  id: number
  createdAt: string
  name: string
  message: string
  hasPhoto: boolean
}

export interface NewPost { name: string; message: string; photo?: string }

export class WrongCodeError extends Error {
  constructor() { super('senha da festa incorreta') }
}

export { isDemo }

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  try {
    return await baseRpc<T>(fn, body)
  } catch (e) {
    if (e instanceof RpcError && e.code === '28P01') throw new WrongCodeError()
    throw e
  }
}

// ───────── modo demonstração (localStorage) ─────────
const DEMO_KEY = 'kpop-universe:mural-demo'
interface DemoPost extends MuralPost { photo?: string }
const demoLoad = (): DemoPost[] => {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY) ?? '[]') as DemoPost[] } catch { return [] }
}
const demoCheck = (code: string) => {
  if (code.trim().toLowerCase() !== MURAL_DEMO_CODE) throw new WrongCodeError()
}

export async function listPosts(code: string): Promise<MuralPost[]> {
  if (isDemo) {
    demoCheck(code)
    return demoLoad().map(({ photo, ...p }) => ({ ...p, hasPhoto: !!photo }))
  }
  const rows = await rpc<{ id: number; created_at: string; name: string; message: string; has_photo: boolean }[]>('mural_list', { code })
  return rows.map((r) => ({ id: r.id, createdAt: r.created_at, name: r.name, message: r.message, hasPhoto: r.has_photo }))
}

export async function getPhoto(code: string, id: number): Promise<string | null> {
  if (isDemo) return demoLoad().find((p) => p.id === id)?.photo ?? null
  return rpc<string | null>('mural_photo', { code, post_id: id })
}

export async function sendPost(code: string, post: NewPost): Promise<number> {
  if (isDemo) {
    demoCheck(code)
    const all = demoLoad()
    const id = Date.now()
    all.unshift({ id, createdAt: new Date().toISOString(), name: post.name, message: post.message, hasPhoto: !!post.photo, photo: post.photo })
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(all))
    } catch {
      throw new Error('o modo demonstração ficou sem espaço neste aparelho')
    }
    return id
  }
  return rpc<number>('mural_post', { code, p_name: post.name, p_message: post.message, p_photo: post.photo ?? null })
}
