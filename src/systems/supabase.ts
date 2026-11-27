/**
 * Conexão com o Supabase (Mural da Festa e Ranking). Funções SQL em docs/supabase.sql.
 *
 * SUPABASE_URL e SUPABASE_ANON_KEY ficam no Supabase em Project Settings → API.
 * A chave "anon" é pública por definição (vai para o navegador de qualquer jeito): pode ficar aqui.
 * NUNCA coloque aqui a chave "service_role".
 *
 * Vazias = modo demonstração: mural e ranking guardam tudo só neste aparelho.
 */
export const SUPABASE_URL = ''
export const SUPABASE_ANON_KEY = ''

export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY

export class RpcError extends Error {
  constructor(message: string, readonly code?: string) { super(message) }
}

export async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { code?: string; message?: string }
    throw new RpcError(err.message || `erro ${res.status}`, err.code)
  }
  return res.json() as Promise<T>
}
