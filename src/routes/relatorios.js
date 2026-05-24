const express    = require('express')
const router     = express.Router()
const { supabaseAdmin } = require('../lib/supabase')
const authMiddleware    = require('../middleware/auth')

router.use(authMiddleware)

// ── GET /api/v1/relatorios/cartao ─────────────────────
// Relatório de gastos de um cartão em um mês
router.get('/cartao', async (req, res) => {
  try {
    const { cofre_id, mes, ano } = req.query

    if (!cofre_id || !mes || !ano) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'cofre_id, mes e ano são obrigatórios'
      })
    }

    // Verifica se é cartão do usuário
    const { data: cofre } = await supabaseAdmin
      .from('cofres')
      .select('id, nome, tipo, icone, cor')
      .eq('id', cofre_id)
      .eq('user_id', req.userId)
      .single()

    if (!cofre) {
      return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Cofre não encontrado' })
    }

    if (cofre.tipo !== 'cartao') {
      return res.status(400).json({ erro: 'nao_e_cartao', mensagem: 'Este cofre não é um cartão de crédito' })
    }

    // Define o período
    const mesNum = parseInt(mes)
    const anoNum = parseInt(ano)
    const dataInicio = `${anoNum}-${String(mesNum).padStart(2,'0')}-01`
    const dataFim    = new Date(anoNum, mesNum, 0).toISOString().split('T')[0]

    // Busca lançamentos do cartão no período
    const { data: lancamentos, error } = await supabaseAdmin
      .from('lancamentos')
      .select(`*, categoria:categorias(id, nome, icone, cor)`)
      .eq('user_id', req.userId)
      .eq('cofre_origem_id', cofre_id)
      .gte('data_lancamento', dataInicio)
      .lte('data_lancamento', dataFim)
      .order('data_lancamento', { ascending: false })

    if (error) throw error

    // Totais
    const totalGasto   = lancamentos.reduce((a, l) => a + Number(l.valor), 0)
    const ticketMedio  = lancamentos.length ? totalGasto / lancamentos.length : 0

    // Por categoria
    const catMap = {}
    lancamentos.forEach(l => {
      const nome = l.categoria?.nome || 'Outros'
      const cor  = l.categoria?.cor  || '#64748b'
      if (!catMap[nome]) catMap[nome] = { nome, cor, valor: 0, quantidade: 0 }
      catMap[nome].valor     += Number(l.valor)
      catMap[nome].quantidade += 1
    })
    const porCategoria = Object.values(catMap)
      .sort((a, b) => b.valor - a.valor)
      .map(c => ({ ...c, percentual: Math.round((c.valor / totalGasto) * 100) }))

    // Por semana
    const porSemana = [
      { semana: '1ª sem', valor: 0 },
      { semana: '2ª sem', valor: 0 },
      { semana: '3ª sem', valor: 0 },
      { semana: '4ª sem', valor: 0 },
    ]
    lancamentos.forEach(l => {
      const dia = new Date(l.data_lancamento + 'T12:00:00').getDate()
      const idx = dia <= 7 ? 0 : dia <= 14 ? 1 : dia <= 21 ? 2 : 3
      porSemana[idx].valor += Number(l.valor)
    })

    // Detalhes do cartão
    const { data: detalhe } = await supabaseAdmin
      .from('cartoes_detalhe')
      .select('limite_total, dia_vencimento, dia_fechamento, bandeira')
      .eq('cofre_id', cofre_id)
      .single()

    return res.json({
      cartao: { ...cofre, ...detalhe },
      periodo: `${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][mesNum-1]} ${anoNum}`,
      data_inicio:    dataInicio,
      data_fim:       dataFim,
      total_gasto:    totalGasto,
      num_transacoes: lancamentos.length,
      ticket_medio:   ticketMedio,
      maior_gasto:    lancamentos[0] ? Math.max(...lancamentos.map(l => Number(l.valor))) : 0,
      por_categoria:  porCategoria,
      por_semana:     porSemana,
      lancamentos,
    })
  } catch (err) {
    console.error('Erro no relatório de cartão:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao gerar relatório' })
  }
})

// ── GET /api/v1/relatorios/banco ──────────────────────
// Extrato de conta bancária
router.get('/banco', async (req, res) => {
  try {
    const { cofre_id, data_inicio, data_fim } = req.query

    if (!cofre_id || !data_inicio || !data_fim) {
      return res.status(400).json({
        erro: 'campos_obrigatorios',
        mensagem: 'cofre_id, data_inicio e data_fim são obrigatórios'
      })
    }

    const { data: cofre } = await supabaseAdmin
      .from('cofres').select('*').eq('id', cofre_id).eq('user_id', req.userId).single()

    if (!cofre) return res.status(404).json({ erro: 'nao_encontrado', mensagem: 'Conta não encontrada' })

    // Lançamentos onde esta conta foi origem OU destino
    const { data: comoOrigem } = await supabaseAdmin
      .from('lancamentos')
      .select(`*, categoria:categorias(nome, icone)`)
      .eq('user_id', req.userId)
      .eq('cofre_origem_id', cofre_id)
      .gte('data_lancamento', data_inicio)
      .lte('data_lancamento', data_fim)

    const { data: comoDestino } = await supabaseAdmin
      .from('lancamentos')
      .select(`*, categoria:categorias(nome, icone)`)
      .eq('user_id', req.userId)
      .eq('cofre_destino_id', cofre_id)
      .gte('data_lancamento', data_inicio)
      .lte('data_lancamento', data_fim)

    // Combina e ordena
    const todos = [
      ...(comoOrigem  || []).map(l => ({ ...l, sentido: 'saida'  })),
      ...(comoDestino || []).map(l => ({ ...l, sentido: 'entrada' })),
    ].sort((a, b) => new Date(b.data_lancamento) - new Date(a.data_lancamento))

    const totalEntrada = (comoDestino || []).reduce((a, l) => a + Number(l.valor), 0)
    const totalSaida   = (comoOrigem  || []).reduce((a, l) => a + Number(l.valor), 0)

    return res.json({
      banco:         cofre,
      periodo:       `${data_inicio} a ${data_fim}`,
      total_entrada: totalEntrada,
      total_saida:   totalSaida,
      saldo_periodo: totalEntrada - totalSaida,
      lancamentos:   todos,
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao gerar extrato' })
  }
})

// ── GET /api/v1/relatorios/mensal ─────────────────────
// Resumo financeiro completo do mês
router.get('/mensal', async (req, res) => {
  try {
    const { mes = new Date().getMonth() + 1, ano = new Date().getFullYear() } = req.query

    const mesNum     = parseInt(mes)
    const anoNum     = parseInt(ano)
    const dataInicio = `${anoNum}-${String(mesNum).padStart(2,'0')}-01`
    const dataFim    = new Date(anoNum, mesNum, 0).toISOString().split('T')[0]

    const { data: lancamentos, error } = await supabaseAdmin
      .from('lancamentos')
      .select(`*, categoria:categorias(nome, icone, cor)`)
      .eq('user_id', req.userId)
      .gte('data_lancamento', dataInicio)
      .lte('data_lancamento', dataFim)

    if (error) throw error

    let receitas = 0, gastos = 0, investimentos = 0

    const catMap = {}
    lancamentos.forEach(l => {
      const v = Number(l.valor)
      if (l.natureza === 'entrada')      receitas      += v
      else if (l.tipo_movimento === 'investimento') investimentos += v
      else if (l.natureza === 'saida')   gastos        += v

      if (l.natureza === 'saida') {
        const nome = l.categoria?.nome || 'Outros'
        const cor  = l.categoria?.cor  || '#64748b'
        if (!catMap[nome]) catMap[nome] = { nome, cor, valor: 0 }
        catMap[nome].valor += v
      }
    })

    const saldo          = receitas - gastos - investimentos
    const taxaPoupanca   = receitas > 0 ? Math.round((saldo / receitas) * 100) : 0
    const porCategoria   = Object.values(catMap)
      .sort((a, b) => b.valor - a.valor)
      .map(c => ({ ...c, percentual: gastos > 0 ? Math.round((c.valor/gastos)*100) : 0 }))

    // Patrimônio
    const { data: cofres } = await supabaseAdmin
      .from('cofres').select('saldo_atual').eq('user_id', req.userId).eq('ativo', true)
    const patrimonio = (cofres || []).reduce((a, c) => a + Number(c.saldo_atual), 0)

    return res.json({
      periodo:       `${['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][mesNum-1]} ${anoNum}`,
      receitas,
      gastos,
      investimentos,
      saldo,
      taxa_poupanca: taxaPoupanca,
      patrimonio_atual: patrimonio,
      por_categoria: porCategoria,
      num_lancamentos: lancamentos.length,
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao gerar resumo mensal' })
  }
})

// ── GET /api/v1/relatorios/evolucao ───────────────────
// Evolução do patrimônio mês a mês
router.get('/evolucao', async (req, res) => {
  try {
    const { meses = 6 } = req.query
    const numMeses = Math.min(24, Math.max(1, parseInt(meses)))
    const resultado = []

    for (let i = numMeses - 1; i >= 0; i--) {
      const data  = new Date()
      data.setMonth(data.getMonth() - i)
      const m   = data.getMonth() + 1
      const a   = data.getFullYear()
      const ini = `${a}-${String(m).padStart(2,'0')}-01`
      const fim = new Date(a, m, 0).toISOString().split('T')[0]

      const { data: lancs } = await supabaseAdmin
        .from('lancamentos')
        .select('natureza, valor, tipo_movimento')
        .eq('user_id', req.userId)
        .gte('data_lancamento', ini)
        .lte('data_lancamento', fim)

      let entrou = 0, saiu = 0
      lancs?.forEach(l => {
        if (l.natureza === 'entrada') entrou += Number(l.valor)
        if (l.natureza === 'saida')   saiu   += Number(l.valor)
      })

      resultado.push({
        mes:    `${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][m-1]}/${a}`,
        entrou,
        saiu,
        saldo: entrou - saiu,
      })
    }

    // Patrimônio atual
    const { data: cofres } = await supabaseAdmin
      .from('cofres').select('saldo_atual').eq('user_id', req.userId).eq('ativo', true)
    const patrimonioAtual = (cofres || []).reduce((a, c) => a + Number(c.saldo_atual), 0)

    const ultimo  = resultado[resultado.length - 1]
    const tendencia = ultimo?.saldo > 0 ? 'crescendo' : ultimo?.saldo < 0 ? 'caindo' : 'estavel'

    return res.json({
      evolucao:        resultado,
      patrimonio_atual: patrimonioAtual,
      tendencia,
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao calcular evolução' })
  }
})

module.exports = router
