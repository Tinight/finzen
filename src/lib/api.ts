// Funções que o navegador usa para falar com nossas rotas de API.
// As rotas no servidor cuidam da autenticação e do banco.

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

  // Lançamentos
  listarLancamentos: () => req('/api/v1/lancamentos'),
  criarLancamento: (lancamento: any) =>
    req('/api/v1/lancamentos', { method: 'POST', body: JSON.stringify(lancamento) }),

  // Categorias
  listarCategorias: () => req('/api/v1/categorias'),

  // IA
  interpretarIA: (mensagem: string, cofres: any[], categorias: any[]) =>
    req('/api/v1/ia/interpretar', {
      method: 'POST',
      body: JSON.stringify({ mensagem, cofres, categorias }),
    }),
}
