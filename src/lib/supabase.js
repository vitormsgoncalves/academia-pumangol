import { createClient } from '@supabase/supabase-js'

// Chave pública (publishable): segura no browser. O acesso aos dados é controlado por RLS e por funções com código de acesso.
export const SUPABASE_URL = 'https://bubbbznikorymvvtopkk.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_24B3V_Kp55rV1vb8qxfFzA_Q-cTRvHD'
export const BUCKET = 'academia'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, storageKey: 'academia-pumangol-auth', flowType: 'pkce', detectSessionInUrl: true },
  realtime: { params: { eventsPerSecond: 10 } },
})

export async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw new Error(error.message)
  return data
}

export function fileUrl(path) {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  if (path.startsWith('templates/') || path.startsWith('brand/')) return new URL(path, document.baseURI).href
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

// relógio do servidor (monotónico: não depende do relógio do dispositivo)
let base = null
let perf0 = 0
export function setServerTime(iso, rttMs = 0) {
  if (!iso) return
  base = new Date(iso).getTime() + rttMs / 2
  perf0 = performance.now()
}
export const serverNow = () => (base === null ? Date.now() : base + (performance.now() - perf0))
