async function req(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.erro || data.mensagem || 'Erro na requisição')
  return data
}

export const api = {
  // Cofres
  listarCofres: () => req('/api/v1/cofres'),
  criarCofre: (cofre: any) => req('/api/v1/cofres', { method: 'POST', body: JSON.stringify(cofre) }),
  editarCofre: (cofre: any) => req('/api/v1/cofres', { method: 'PUT', body: JSON.stringify(cofre) }),
  excluirCofre: (id: string) => req(`/api/v1/cofres?id=${id}`, { method: 'DELETE' }),

  // Lançamentos
  listarLancamentos: (params?: { mes?: number; ano?: number; limit?: number }) => {
    const q = new URLSearchParams()
    if (params?.mes) q.set('mes', String(params.mes))
    if (params?.ano) q.set('ano', String(params.ano))
    if (params?.limit) q.set('limit', String(params.limit))
    return req(`/api/v1/lancamentos?${q.toString()}`)
  },
  criarLancamento: (lancamento: any) =>
    req('/api/v1/lancamentos', { method: 'POST', body: JSON.stringify(lancamento) }),
  editarLancamento: (lancamento: any) =>
    req('/api/v1/lancamentos', { method: 'PUT', body: JSON.stringify(lancamento) }),
  excluirLancamento: (id: string) => req(`/api/v1/lancamentos?id=${id}`, { method: 'DELETE' }),

  // Categorias
  listarCategorias: () => req('/api/v1/categorias'),

  // Metas
  listarMetas: () => req('/api/v1/metas'),
  criarMeta: (meta: any) => req('/api/v1/metas', { method: 'POST', body: JSON.stringify(meta) }),
  excluirMeta: (id: string) => req(`/api/v1/metas?id=${id}`, { method: 'DELETE' }),

  // Investimentos
  listarInvestimentos: () => req('/api/v1/investimentos'),
  criarInvestimento: (inv: any) => req('/api/v1/investimentos', { method: 'POST', body: JSON.stringify(inv) }),
  aportarInvestimento: (data: any) => req('/api/v1/investimentos', { method: 'PUT', body: JSON.stringify(data) }),
  excluirInvestimento: (id: string) => req(`/api/v1/investimentos?id=${id}`, { method: 'DELETE' }),

  // IA
  interpretarIA: (mensagem: string, cofres: any[], categorias: any[]) =>
    req('/api/v1/ia/interpretar', {
      method: 'POST',
      body: JSON.stringify({ mensagem, cofres, categorias }),
    }),
}
