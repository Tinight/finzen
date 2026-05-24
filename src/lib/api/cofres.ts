import { createClient } from '@/lib/supabase/client'
import type { Cofre } from '@/types'

export async function getCofres(tipo?: string): Promise<Cofre[]> {
  const supabase = createClient()
  let query = supabase
    .from('cofres')
    .select(`*, cartao_detalhe:cartoes_detalhe(*)`)
    .eq('ativo', true)
    .order('ordem', { ascending: true })

  if (tipo) query = query.eq('tipo', tipo)

  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function getCofre(id: string): Promise<Cofre> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('cofres')
    .select(`*, cartao_detalhe:cartoes_detalhe(*)`)
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function criarCofre(cofre: Partial<Cofre> & {
  limite_total?: number
  dia_vencimento?: number
  dia_fechamento?: number
  bandeira?: string
}): Promise<Cofre> {
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Não autenticado')

  const { limite_total, dia_vencimento, dia_fechamento, bandeira, ...dadosCofre } = cofre

  const payload = {
    ...dadosCofre,
    user_id: user.id,
    saldo_atual: Number(cofre.saldo_inicial) || 0,
  }

  const { data: novoCofre, error } = await supabase
    .from('cofres')
    .insert(payload)
    .select()
    .single()

  if (error) throw new Error(error.message)

  if (cofre.tipo === 'cartao' && limite_total && dia_vencimento && dia_fechamento) {
    const { error: errDetalhe } = await supabase
      .from('cartoes_detalhe')
      .insert({
        cofre_id: novoCofre.id,
        limite_total,
        dia_vencimento,
        dia_fechamento,
        bandeira
      })
    if (errDetalhe) throw new Error(errDetalhe.message)
  }

  return novoCofre
}

export async function atualizarCofre(id: string, dados: Partial<Cofre>): Promise<Cofre> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('cofres')
    .update(dados)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getPatrimonio() {
  const cofres = await getCofres()
  const total     = cofres.reduce((a, c) => a + c.saldo_atual, 0)
  const ativos    = cofres.filter(c => c.saldo_atual > 0).reduce((a, c) => a + c.saldo_atual, 0)
  const dividas   = Math.abs(cofres.filter(c => c.saldo_atual < 0).reduce((a, c) => a + c.saldo_atual, 0))
  const por_tipo  = {
    banco:     cofres.filter(c => c.tipo === 'banco').reduce((a, c) => a + c.saldo_atual, 0),
    cartao:    cofres.filter(c => c.tipo === 'cartao').reduce((a, c) => a + c.saldo_atual, 0),
    corretora: cofres.filter(c => c.tipo === 'corretora').reduce((a, c) => a + c.saldo_atual, 0),
    dinheiro:  cofres.filter(c => c.tipo === 'dinheiro').reduce((a, c) => a + c.saldo_atual, 0),
  }
  return { total, ativos, dividas, por_tipo, cofres }
}