const express = require('express')
const router  = express.Router()
const { supabaseAdmin } = require('../lib/supabase')
const authMiddleware = require('../middleware/auth')

// Todas as rotas exigem autenticação
router.use(authMiddleware)

// ── GET /api/v1/cofres ────────────────────────────────
// Lista todos os cofres do usuário
router.get('/', async (req, res) => {
  try {
    const { tipo, ativo = 'true' } = req.query

    let query = supabaseAdmin
      .from('cofres')
      .select('*')
      .eq('user_id', req.userId)
      .eq('ativo', ativo === 'true')
      .order('ordem', { ascending: true })

    if (tipo) query = query.eq('tipo', tipo)

    const { data: cofres, error } = await query
    if (error) throw error

    // Para cartões, busca os detalhes extras
    const cofresComDetalhes = await Promise.all(
      cofres.map(async (cofre) => {
        if (cofre.tipo !== 'cartao') return cofre

        const { data: detalhe } = await supabaseAdmin
          .from('cartoes_detalhe')
          .select('limite_total, dia_vencimento, dia_fechamento, bandeira')
          .eq('cofre_id', cofre.id)
          .single()

        return { ...cofre, detalhe_cartao: detalhe }
      })
    )

    return res.json({ cofres: cofresComDetalhes })
  } catch (err) {
    console.error('Erro ao listar cofres:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao listar cofres' })
  }
})

// ── GET /api/v1/cofres/patrimonio ─────────────────────
// Patrimônio líquido total
router.get('/patrimonio', async (req, res) => {
  try {
    const { data: cofres, error } = await supabaseAdmin
      .from('cofres')
      .select('tipo, saldo_atual')
      .eq('user_id', req.userId)
      .eq('ativo', true)

    if (error) throw error

    const porTipo = { banco: 0, cartao: 0, corretora: 0, dinheiro: 0 }
    let totalAtivos = 0
    let totalDividas = 0

    cofres.forEach(c => {
      porTipo[c.tipo] = (porTipo[c.tipo] || 0) + Number(c.saldo_atual)
      if (c.saldo_atual >= 0) totalAtivos  += Number(c.saldo_atual)
      else                    totalDividas += Number(c.saldo_atual)
    })

    const patrimonio = totalAtivos + totalDividas // totalDividas já é negativo

    return res.json({
      patrimonio,
      total_ativos:  totalAtivos,
      total_dividas: Math.abs(totalDividas),
      por_tipo:      porTipo,
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao calcular patrimônio' })
  }
})

// ── POST /api/v1/cofres ───────────────────────────────
// Criar novo cofre
router.post('/', async (req, res) => {
  try {
    const {
      nome, tipo, saldo_inicial = 0, cor, icone, ordem = 0,
      // Campos extras para cartão
      limite_total, dia_vencimento, dia_fechamento, bandeira
    } = req.body

    if (!nome || !tipo) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'nome e tipo são obrigatórios'
      })
    }

    const tiposValidos = ['banco', 'cartao', 'corretora', 'dinheiro']
    if (!tiposValidos.includes(tipo)) {
      return res.status(400).json({
        erro: 'tipo_invalido',
        mensagem: `tipo deve ser: ${tiposValidos.join(', ')}`
      })
    }

    if (tipo === 'cartao' && (!limite_total || !dia_vencimento || !dia_fechamento)) {
      return res.status(400).json({
        erro: 'campos_obrigatorios_cartao',
        mensagem: 'Cartão exige: limite_total, dia_vencimento, dia_fechamento'
      })
    }

    // Cria o cofre
    const { data: cofre, error } = await supabaseAdmin
      .from('cofres')
      .insert({
        user_id:       req.userId,
        nome,
        tipo,
        saldo_atual:   Number(saldo_inicial),
        saldo_inicial: Number(saldo_inicial),
        cor,
        icone,
        ordem,
      })
      .select()
      .single()

    if (error) throw error

    // Se for cartão, cria os detalhes
    if (tipo === 'cartao') {
      await supabaseAdmin.from('cartoes_detalhe').insert({
        cofre_id:       cofre.id,
        limite_total:   Number(limite_total),
        dia_vencimento: Number(dia_vencimento),
        dia_fechamento: Number(dia_fechamento),
        bandeira:       bandeira || null,
      })
    }

    return res.status(201).json({
      cofre,
      mensagem: `${nome} adicionado aos seus cofres!`
    })
  } catch (err) {
    console.error('Erro ao criar cofre:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao criar cofre' })
  }
})

// ── GET /api/v1/cofres/:id ────────────────────────────
// Detalhes de um cofre
router.get('/:id', async (req, res) => {
  try {
    const { data: cofre, error } = await supabaseAdmin
      .from('cofres')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.userId)
      .single()

    if (error || !cofre) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Cofre não encontrado' })
    }

    let resultado = { ...cofre }

    if (cofre.tipo === 'cartao') {
      const { data: detalhe } = await supabaseAdmin
        .from('cartoes_detalhe')
        .select('*')
        .eq('cofre_id', cofre.id)
        .single()
      resultado.detalhe_cartao = detalhe
    }

    return res.json({ cofre: resultado })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao buscar cofre' })
  }
})

// ── PATCH /api/v1/cofres/:id ──────────────────────────
// Atualizar cofre
router.patch('/:id', async (req, res) => {
  try {
    // Verifica se é do usuário
    const { data: cofre } = await supabaseAdmin
      .from('cofres').select('id').eq('id', req.params.id).eq('user_id', req.userId).single()

    if (!cofre) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Cofre não encontrado' })
    }

    const { nome, cor, icone, ordem, ativo } = req.body
    const updates = {}
    if (nome  !== undefined) updates.nome  = nome
    if (cor   !== undefined) updates.cor   = cor
    if (icone !== undefined) updates.icone = icone
    if (ordem !== undefined) updates.ordem = ordem
    if (ativo !== undefined) updates.ativo = ativo
    updates.updated_at = new Date().toISOString()

    const { data, error } = await supabaseAdmin
      .from('cofres').update(updates).eq('id', req.params.id).select().single()

    if (error) throw error

    return res.json({ cofre: data })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao atualizar cofre' })
  }
})

module.exports = router
