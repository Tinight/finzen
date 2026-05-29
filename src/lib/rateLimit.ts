// Rate limiting simples em memória (funciona no Vercel com Edge Runtime)
// Para produção em escala usar Upstash Redis

interface RateLimitEntry {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

// Limpa entradas antigas a cada 5 minutos
setInterval(() => {
  const now = Date.now()
  Array.from(store.entries()).forEach(([key, entry]) => {
    if (entry.resetAt < now) store.delete(key)
  })
}, 5 * 60 * 1000)

interface RateLimitOptions {
  windowMs: number  // janela em ms
  max: number       // máximo de requests na janela
}

export function rateLimit(key: string, options: RateLimitOptions): { ok: boolean; retryAfter?: number } {
  const now = Date.now()
  const entry = store.get(key)

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + options.windowMs })
    return { ok: true }
  }

  if (entry.count >= options.max) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) }
  }

  entry.count++
  return { ok: true }
}

// Limites pré-definidos
export const LIMITS = {
  IA: { windowMs: 60_000, max: 15 },        // 15 requests/min na IA
  API_GERAL: { windowMs: 60_000, max: 100 }, // 100 requests/min nas APIs normais
  AUTH: { windowMs: 15 * 60_000, max: 10 },  // 10 tentativas em 15min no auth
}
