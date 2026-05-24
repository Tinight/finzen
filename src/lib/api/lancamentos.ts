import { createClient } from '@/lib/supabase/client'
import type { Lancamento } from '@/types'

const supabase = createClient()

export interface FiltrosLancamento {
  data_inicio?: string
  data_fim?: string
  cofre_origem_id?: string
  cofre_destino_id?: string
  categoria_id?: string
  tipo_movimento?: string
  natureza?: string
  page?: number
  limit?: number
}

export async function getLancamentos(filtros: FiltrosLancamento = {}) {
  const { page = 1, limit = 50, ...rest } = filtros
  const offset = (page - 1) * limit

  let query = supabase
    .from('lancamentos')
    .select(`
      *,
      cofre_origem:cofres!cofre_origem_id(id, nome, tipo, cor, icone),
      cofre_destino:cofres!cofre_destino_id(id, nome, tipo, cor, icone),
      categoria:categorias(id, nome, icone, cor)
    `, { count: 'exact' })
    .order('data_lancamento', { ascending: false })
    .order('created_at',      { ascending: false })
    .range(offset, offset + limit - 1)

  if (rest.data_inicio)      query = query.gte('data_lancamento', rest.data_inicio)
  if (rest.data_fim)         query = query.lte('data_lancamento', rest.data_fim)
  if (rest.cofre_origem_id)  query = query.eq('cofre_origem_id',  rest.cofre_origem_id)
  if (rest.cofre_destino_id) query = query.eq('cofre_destino_id', rest.cofre_destino_id)
  if (rest.categoria_id)     query = query.eq('categoria_id',     rest.categoria_id)
  if (rest.tipo_movimento)   query = query.eq('tipo_movimento',   rest.tipo_movimento)
  if (rest.natureza)         query = query.eq('natureza',         rest.natureza)

  const { data, error, count } = await query
  if (error) throw error

  const lancamentos = data || []
  const total_entrada = lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const total_saida   = lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)

  return {
    lancamentos,
    total: count || 0,
    pagina: page,
    total_paginas: Math.ceil((count || 0) / limit),
    resumo: { total_entrada, total_saida, saldo: total_entrada - total_saida },
  }
}

export async function getLancamento(id: string): Promise<Lancamento> {
  const { data, error } = await supabase
    .from('lancamentos')
    .select(`
      *,
      cofre_origem:cofres!cofre_origem_id(*),
      cofre_destino:cofres!cofre_destino_id(*),
      categoria:categorias(*)
    `)
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function criarLancamento(lancamento: Partial<Lancamento>): Promise<Lancamento> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado')

  const { data, error } = await supabase
    .from('lancamentos')
    .insert({ ...lancamento, user_id: user.id })
    .select(`*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo), cofre_destino:cofres!cofre_destino_id(id,nome,tipo), categoria:categorias(id,nome,icone,cor)`)
    .single()
  if (error) throw error
  return data
}

export async function atualizarLancamento(id: string, dados: Partial<Lancamento>): Promise<Lancamento> {
  const { data, error } = await supabase
    .from('lancamentos')
    .update(dados)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function excluirLancamento(id: string): Promise<void> {
  const { error } = await supabase.from('lancamentos').delete().eq('id', id)
  if (error) throw error
}

export async function getFluxoMensal(mes: number, ano: number) {
  const dataInicio = `${ano}-${String(mes).padStart(2,'0')}-01`
  const dataFim    = new Date(ano, mes, 0).toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('lancamentos')
    .select('valor, natureza, categoria_id, categoria:categorias(id,nome,icone,cor)')
    .gte('data_lancamento', dataInicio)
    .lte('data_lancamento', dataFim)

  if (error) throw error
  const lancamentos = data || []

  const receitas    = lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const gastos      = lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
  const saldo       = receitas - gastos
  const taxa_poupanca = receitas > 0 ? Math.round((saldo / receitas) * 100) : 0

  // Por categoria
  const porCategoria: Record<string, { categoria: any; valor: number }> = {}
  lancamentos.filter(l => l.natureza === 'saida').forEach(l => {
    const catId = l.categoria_id || 'sem-categoria'
    if (!porCategoria[catId]) porCategoria[catId] = { categoria: l.categoria, valor: 0 }
    porCategoria[catId].valor += l.valor
  })

  return {
    receitas, gastos, saldo, taxa_poupanca,
    por_categoria: Object.values(porCategoria)
      .sort((a, b) => b.valor - a.valor)
      .map(item => ({
        ...item,
        percentual: gastos > 0 ? Math.round((item.valor / gastos) * 100) : 0
      }))
  }
}
