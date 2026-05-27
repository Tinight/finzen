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

  // Parcelamentos
  listarParcelamentos: () => req('/api/v1/parcelamentos'),
  criarParcelamento: (p: any) => req('/api/v1/parcelamentos', { method: 'POST', body: JSON.stringify(p) }),
  excluirParcelamento: (id: string) => req(`/api/v1/parcelamentos?id=${id}`, { method: 'DELETE' }),

  // Recorrências
  listarRecorrencias: () => req('/api/v1/recorrencias'),
  criarRecorrencia: (r: any) => req('/api/v1/recorrencias', { method: 'POST', body: JSON.stringify(r) }),
  editarRecorrencia: (r: any) => req('/api/v1/recorrencias', { method: 'PUT', body: JSON.stringify(r) }),
  excluirRecorrencia: (id: string) => req(`/api/v1/recorrencias?id=${id}`, { method: 'DELETE' }),
  executarRecorrencia: (id: string) => req('/api/v1/recorrencias', { method: 'PATCH', body: JSON.stringify({ id }) }),

  // Fatura
  listarFaturas: (params?: { cofre_id?: string; mes?: number; ano?: number }) => {
    const q = new URLSearchParams()
    if (params?.cofre_id) q.set('cofre_id', params.cofre_id)
    if (params?.mes) q.set('mes', String(params.mes))
    if (params?.ano) q.set('ano', String(params.ano))
    return req(`/api/v1/fatura?${q.toString()}`)
  },

  // Financiamentos
  listarFinanciamentos: () => req('/api/v1/financiamentos'),
  criarFinanciamento: (f: any) => req('/api/v1/financiamentos', { method: 'POST', body: JSON.stringify(f) }),
  pagarParcelaFinanciamento: (id: string) => req('/api/v1/financiamentos', { method: 'PUT', body: JSON.stringify({ id, registrar_pagamento: true }) }),
  excluirFinanciamento: (id: string) => req(`/api/v1/financiamentos?id=${id}`, { method: 'DELETE' }),

  // IA
  interpretarIA: (mensagem: string, cofres: any[], categorias: any[], historico?: any[]) =>
    req('/api/v1/ia/interpretar', {
      method: 'POST',
      body: JSON.stringify({ mensagem, cofres, categorias, historico }),
    }),
  analisarMes: (data: { mes: number; ano: number; lancamentos: any[]; categorias: any[]; cofres: any[] }) =>
    req('/api/v1/ia/analise', { method: 'POST', body: JSON.stringify(data) }),
}
