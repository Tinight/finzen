const { supabaseAdmin } = require('../lib/supabase')

/**
 * Atualiza o saldo de um cofre somando ou subtraindo um valor.
 * @param {string} cofreId - UUID do cofre
 * @param {number} valor   - Valor positivo (soma) ou negativo (subtrai)
 */
async function atualizarSaldo(cofreId, valor) {
  if (!cofreId || valor === 0) return null

  // Busca o saldo atual
  const { data: cofre, error: erroBusca } = await supabaseAdmin
    .from('cofres')
    .select('id, nome, saldo_atual')
    .eq('id', cofreId)
    .single()

  if (erroBusca || !cofre) throw new Error(`Cofre ${cofreId} não encontrado`)

  const novoSaldo = Number(cofre.saldo_atual) + Number(valor)

  const { data: atualizado, error } = await supabaseAdmin
    .from('cofres')
    .update({ saldo_atual: novoSaldo, updated_at: new Date().toISOString() })
    .eq('id', cofreId)
    .select('id, nome, saldo_atual')
    .single()

  if (error) throw error

  return {
    id:             cofre.id,
    nome:           cofre.nome,
    saldo_anterior: Number(cofre.saldo_atual),
    saldo_atual:    novoSaldo,
  }
}

/**
 * Aplica as movimentações de saldo conforme o tipo de lançamento.
 * Retorna array com os cofres atualizados.
 */
async function aplicarMovimentacao(lancamento) {
  const { natureza, valor, cofre_origem_id, cofre_destino_id, tipo_movimento } = lancamento
  const atualizados = []

  if (natureza === 'saida') {
    // Debita da origem
    if (cofre_origem_id) {
      const r = await atualizarSaldo(cofre_origem_id, -Math.abs(valor))
      if (r) atualizados.push(r)
    }
  }

  else if (natureza === 'entrada') {
    // Credita no destino
    if (cofre_destino_id) {
      const r = await atualizarSaldo(cofre_destino_id, Math.abs(valor))
      if (r) atualizados.push(r)
    }
  }

  else if (natureza === 'transferencia') {
    // Debita na origem e credita no destino
    if (cofre_origem_id) {
      const r = await atualizarSaldo(cofre_origem_id, -Math.abs(valor))
      if (r) atualizados.push(r)
    }
    if (cofre_destino_id) {
      const r = await atualizarSaldo(cofre_destino_id, Math.abs(valor))
      if (r) atualizados.push(r)
    }
  }

  return atualizados
}

/**
 * Reverte as movimentações de um lançamento (para exclusão).
 */
async function reverterMovimentacao(lancamento) {
  const { natureza, valor, cofre_origem_id, cofre_destino_id } = lancamento
  const revertidos = []

  if (natureza === 'saida' && cofre_origem_id) {
    const r = await atualizarSaldo(cofre_origem_id, Math.abs(valor))
    if (r) revertidos.push(r)
  }

  else if (natureza === 'entrada' && cofre_destino_id) {
    const r = await atualizarSaldo(cofre_destino_id, -Math.abs(valor))
    if (r) revertidos.push(r)
  }

  else if (natureza === 'transferencia') {
    if (cofre_origem_id) {
      const r = await atualizarSaldo(cofre_origem_id, Math.abs(valor))
      if (r) revertidos.push(r)
    }
    if (cofre_destino_id) {
      const r = await atualizarSaldo(cofre_destino_id, -Math.abs(valor))
      if (r) revertidos.push(r)
    }
  }

  return revertidos
}

module.exports = { atualizarSaldo, aplicarMovimentacao, reverterMovimentacao }
