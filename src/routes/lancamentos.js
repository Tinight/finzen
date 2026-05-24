const express = require('express')
const router  = express.Router()
const { supabaseAdmin } = require('../lib/supabase')
const authMiddleware = require('../middleware/auth')
const { aplicarMovimentacao, reverterMovimentacao } = require('../services/saldo')

router.use(authMiddleware)

// ── GET /api/v1/lancamentos ───────────────────────────
// Lista lançamentos com filtros
router.get('/', async (req, res) => {
  try {
    const {
      data_inicio, data_fim,
      cofre_origem_id, cofre_destino_id,
      categoria_id, tipo_movimento, natureza,
      page = 1, limit = 50
    } = req.query

    const pageNum  = Math.max(1, parseInt(page))
    const limitNum = Math.min(200, Math.max(1, parseInt(limit)))
    const offset   = (pageNum - 1) * limitNum

    let query = supabaseAdmin
      .from('lancamentos')
      .select(`
        *,
        cofre_origem:cofres!cofre_origem_id(id, nome, tipo, icone, cor),
        cofre_destino:cofres!cofre_destino_id(id, nome, tipo, icone, cor),
        categoria:categorias(id, nome, icone, cor)
      `, { count: 'exact' })
      .eq('user_id', req.userId)
      .order('data_lancamento', { ascending: false })
      .order('created_at',      { ascending: false })
      .range(offset, offset + limitNum - 1)

    if (data_inicio)      query = query.gte('data_lancamento', data_inicio)
    if (data_fim)         query = query.lte('data_lancamento', data_fim)
    if (cofre_origem_id)  query = query.eq('cofre_origem_id', cofre_origem_id)
    if (cofre_destino_id) query = query.eq('cofre_destino_id', cofre_destino_id)
    if (categoria_id)     query = query.eq('categoria_id', categoria_id)
    if (tipo_movimento)   query = query.eq('tipo_movimento', tipo_movimento)
    if (natureza)         query = query.eq('natureza', natureza)

    const { data: lancamentos, count, error } = await query
    if (error) throw error

    // Calcula resumo do período filtrado
    const { data: resumoData } = await supabaseAdmin
      .from('lancamentos')
      .select('natureza, valor')
      .eq('user_id', req.userId)
      .gte('data_lancamento', data_inicio || '2000-01-01')
      .lte('data_lancamento', data_fim    || '2100-12-31')

    const resumo = {
      total_entrada: 0,
      total_saida:   0,
      saldo:         0,
    }

    resumoData?.forEach(l => {
      if (l.natureza === 'entrada')      resumo.total_entrada += Number(l.valor)
      else if (l.natureza === 'saida')   resumo.total_saida   += Number(l.valor)
    })
    resumo.saldo = resumo.total_entrada - resumo.total_saida

    return res.json({
      lancamentos,
      total:         count || 0,
      pagina:        pageNum,
      total_paginas: Math.ceil((count || 0) / limitNum),
      resumo,
    })
  } catch (err) {
    console.error('Erro ao listar lançamentos:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao listar lançamentos' })
  }
})

// ── POST /api/v1/lancamentos ──────────────────────────
// Registrar novo lançamento
router.post('/', async (req, res) => {
  try {
    const {
      descricao, valor, tipo_movimento, natureza,
      cofre_origem_id, cofre_destino_id,
      categoria_id, data_lancamento,
      observacao, origem_registro = 'app'
    } = req.body

    // Validações obrigatórias
    if (!descricao || !valor || !tipo_movimento || !natureza) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'descricao, valor, tipo_movimento e natureza são obrigatórios'
      })
    }

    const tiposValidos = ['pix','debito','credito','dinheiro','investimento','transferencia','receita']
    if (!tiposValidos.includes(tipo_movimento)) {
      return res.status(400).json({
        erro: 'tipo_invalido',
        mensagem: `tipo_movimento deve ser: ${tiposValidos.join(', ')}`
      })
    }

    const naturezasValidas = ['entrada','saida','transferencia']
    if (!naturezasValidas.includes(natureza)) {
      return res.status(400).json({
        erro: 'natureza_invalida',
        mensagem: `natureza deve ser: ${naturezasValidas.join(', ')}`
      })
    }

    // Saída precisa de origem, entrada precisa de destino
    if (natureza === 'saida' && !cofre_origem_id) {
      return res.status(400).json({
        erro: 'origem_obrigatoria',
        mensagem: 'De qual conta ou cartão saiu esse dinheiro?'
      })
    }

    if (natureza === 'entrada' && !cofre_destino_id) {
      return res.status(400).json({
        erro: 'destino_obrigatorio',
        mensagem: 'Em qual conta o dinheiro chegou?'
      })
    }

    if (natureza === 'transferencia' && (!cofre_origem_id || !cofre_destino_id)) {
      return res.status(400).json({
        erro: 'origem_destino_obrigatorios',
        mensagem: 'Transferência precisa de origem e destino'
      })
    }

    // Verifica se os cofres pertencem ao usuário
    if (cofre_origem_id) {
      const { data: c } = await supabaseAdmin
        .from('cofres').select('id').eq('id', cofre_origem_id).eq('user_id', req.userId).single()
      if (!c) return res.status(422).json({ erro: 'cofre_invalido', mensagem: 'Cofre de origem não encontrado' })
    }

    if (cofre_destino_id) {
      const { data: c } = await supabaseAdmin
        .from('cofres').select('id').eq('id', cofre_destino_id).eq('user_id', req.userId).single()
      if (!c) return res.status(422).json({ erro: 'cofre_invalido', mensagem: 'Cofre de destino não encontrado' })
    }

    const hoje = new Date().toISOString().split('T')[0]

    // Cria o lançamento
    const { data: lancamento, error } = await supabaseAdmin
      .from('lancamentos')
      .insert({
        user_id:         req.userId,
        descricao,
        valor:           Math.abs(Number(valor)),
        tipo_movimento,
        natureza,
        cofre_origem_id:  cofre_origem_id  || null,
        cofre_destino_id: cofre_destino_id || null,
        categoria_id:     categoria_id     || null,
        data_lancamento:  data_lancamento  || hoje,
        observacao:       observacao       || null,
        origem_registro,
      })
      .select()
      .single()

    if (error) throw error

    // Atualiza os saldos dos cofres
    const cofresAtualizados = await aplicarMovimentacao(lancamento)

    return res.status(201).json({
      lancamento,
      cofres_atualizados: cofresAtualizados,
      mensagem: `✅ ${descricao} registrado!`
    })
  } catch (err) {
    console.error('Erro ao criar lançamento:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao registrar lançamento' })
  }
})

// ── GET /api/v1/lancamentos/:id ───────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { data: lancamento, error } = await supabaseAdmin
      .from('lancamentos')
      .select(`
        *,
        cofre_origem:cofres!cofre_origem_id(id, nome, tipo, icone, cor),
        cofre_destino:cofres!cofre_destino_id(id, nome, tipo, icone, cor),
        categoria:categorias(id, nome, icone, cor)
      `)
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .single()

    if (error || !lancamento) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Lançamento não encontrado' })
    }

    return res.json({ lancamento })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao buscar lançamento' })
  }
})

// ── PATCH /api/v1/lancamentos/:id ────────────────────
// Corrigir descrição, categoria, data ou observação
router.patch('/:id', async (req, res) => {
  try {
    const { data: lancamento } = await supabaseAdmin
      .from('lancamentos').select('*').eq('id', req.params.id).eq('user_id', req.userId).single()

    if (!lancamento) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Lançamento não encontrado' })
    }

    const { descricao, categoria_id, data_lancamento, observacao } = req.body
    const updates = { updated_at: new Date().toISOString() }

    if (descricao)        updates.descricao        = descricao
    if (categoria_id)     updates.categoria_id     = categoria_id
    if (data_lancamento)  updates.data_lancamento  = data_lancamento
    if (observacao !== undefined) updates.observacao = observacao

    const { data, error } = await supabaseAdmin
      .from('lancamentos').update(updates).eq('id', req.params.id).select().single()

    if (error) throw error

    return res.json({ lancamento: data })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao atualizar lançamento' })
  }
})

// ── DELETE /api/v1/lancamentos/:id ───────────────────
// Excluir lançamento e reverter saldos
router.delete('/:id', async (req, res) => {
  try {
    const { data: lancamento } = await supabaseAdmin
      .from('lancamentos').select('*').eq('id', req.params.id).eq('user_id', req.userId).single()

    if (!lancamento) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Lançamento não encontrado' })
    }

    if (lancamento.parcelamento_id) {
      return res.status(400).json({
        erro: 'parte_de_parcelamento',
        mensagem: 'Este lançamento faz parte de uma compra parcelada. Exclua pelo parcelamento.'
      })
    }

    // Reverte os saldos antes de excluir
    const cofresRevertidos = await reverterMovimentacao(lancamento)

    // Exclui o lançamento
    const { error } = await supabaseAdmin
      .from('lancamentos').delete().eq('id', req.params.id)

    if (error) throw error

    return res.json({
      sucesso: true,
      cofres_revertidos: cofresRevertidos
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao excluir lançamento' })
  }
})

module.exports = router
