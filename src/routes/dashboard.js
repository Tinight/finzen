const express = require('express')
const router  = express.Router()
const { supabaseAdmin } = require('../lib/supabase')
const authMiddleware    = require('../middleware/auth')

router.use(authMiddleware)

// ── GET /api/v1/dashboard/resumo ──────────────────────
// Todos os dados para o dashboard em uma única requisição
router.get('/resumo', async (req, res) => {
  try {
    const agora  = new Date()
    const mes    = parseInt(req.query.mes) || agora.getMonth() + 1
    const ano    = parseInt(req.query.ano) || agora.getFullYear()
    const ini    = `${ano}-${String(mes).padStart(2,'0')}-01`
    const fim    = new Date(ano, mes, 0).toISOString().split('T')[0]

    // 1. Cofres (patrimônio)
    const { data: cofres } = await supabaseAdmin
      .from('cofres')
      .select('id, nome, tipo, saldo_atual, icone, cor, ordem')
      .eq('user_id', req.userId)
      .eq('ativo', true)
      .order('ordem')

    const totalAtivos  = (cofres || []).filter(c => c.saldo_atual >= 0).reduce((a,c) => a + Number(c.saldo_atual), 0)
    const totalDividas = Math.abs((cofres || []).filter(c => c.saldo_atual < 0).reduce((a,c) => a + Number(c.saldo_atual), 0))
    const patrimonio   = totalAtivos - totalDividas

    // 2. Lançamentos do mês
    const { data: lancamentos } = await supabaseAdmin
      .from('lancamentos')
      .select(`*, categoria:categorias(nome, icone, cor), cofre_origem:cofres!cofre_origem_id(nome, tipo)`)
      .eq('user_id', req.userId)
      .gte('data_lancamento', ini)
      .lte('data_lancamento', fim)
      .order('data_lancamento', { ascending: false })

    let receitas = 0, gastos = 0, investimentos = 0
    const catMap = {}

    ;(lancamentos || []).forEach(l => {
      const v = Number(l.valor)
      if (l.natureza === 'entrada')                      receitas      += v
      else if (l.tipo_movimento === 'investimento')      investimentos += v
      else if (l.natureza === 'saida')                   gastos        += v

      if (l.natureza === 'saida') {
        const nome = l.categoria?.nome || 'Outros'
        const cor  = l.categoria?.cor  || '#64748b'
        if (!catMap[nome]) catMap[nome] = { nome, cor, valor: 0 }
        catMap[nome].valor += v
      }
    })

    const saldo          = receitas - gastos
    const taxaPoupanca   = receitas > 0 ? Math.round((saldo / receitas) * 100) : 0
    const porCategoria   = Object.values(catMap).sort((a,b) => b.valor - a.valor)

    // 3. Metas do mês com progresso
    const { data: metas } = await supabaseAdmin
      .from('metas')
      .select('*, categoria:categorias(nome)')
      .eq('user_id', req.userId)
      .eq('ativo', true)
      .eq('periodo', 'mensal')

    const metasComProgresso = (metas || []).map(m => {
      let valorAtual = 0
      if (m.tipo === 'gasto' && m.categoria_id) {
        valorAtual = (lancamentos || [])
          .filter(l => l.categoria_id === m.categoria_id && l.natureza === 'saida')
          .reduce((a, l) => a + Number(l.valor), 0)
      }
      const pct = Math.round((valorAtual / Number(m.valor_meta)) * 100)
      return {
        ...m,
        valor_atual: valorAtual,
        percentual:  pct,
        status:      pct >= 100 ? 'estourado' : pct >= 85 ? 'alerta' : 'ok',
      }
    })

    // 4. Alertas
    const alertas = []
    metasComProgresso.filter(m => m.status !== 'ok').forEach(m => {
      alertas.push({
        tipo:     m.status,
        mensagem: m.status === 'estourado'
          ? `Meta de ${m.categoria?.nome || m.descricao} estourada!`
          : `Atenção: ${m.percentual}% da meta de ${m.categoria?.nome || m.descricao}`,
      })
    })

    // Alerta de faturas próximas
    const hoje = new Date().getDate()
    const cofresCartao = (cofres || []).filter(c => c.tipo === 'cartao' && c.saldo_atual < 0)
    if (cofresCartao.length > 0) {
      alertas.push({
        tipo:     'fatura',
        mensagem: `${cofresCartao.length} fatura(s) em aberto`,
      })
    }

    return res.json({
      patrimonio: {
        total:       patrimonio,
        ativos:      totalAtivos,
        dividas:     totalDividas,
      },
      cofres: cofres || [],
      fluxo_mes: {
        receitas,
        gastos,
        investimentos,
        saldo,
        taxa_poupanca: taxaPoupanca,
      },
      por_categoria:        porCategoria,
      ultimos_lancamentos:  (lancamentos || []).slice(0, 6),
      metas:                metasComProgresso,
      alertas,
    })
  } catch (err) {
    console.error('Erro no dashboard:', err)
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao carregar dashboard' })
  }
})

// ── GET /api/v1/dashboard/evolucao ────────────────────
// Dados para o gráfico de evolução
router.get('/evolucao', async (req, res) => {
  try {
    const numMeses = Math.min(12, Math.max(1, parseInt(req.query.meses || 6)))
    const evolucao = []

    for (let i = numMeses - 1; i >= 0; i--) {
      const d   = new Date()
      d.setMonth(d.getMonth() - i)
      const m   = d.getMonth() + 1
      const a   = d.getFullYear()
      const ini = `${a}-${String(m).padStart(2,'0')}-01`
      const fim = new Date(a, m, 0).toISOString().split('T')[0]

      const { data: lancs } = await supabaseAdmin
        .from('lancamentos')
        .select('natureza, valor')
        .eq('user_id', req.userId)
        .gte('data_lancamento', ini)
        .lte('data_lancamento', fim)

      let entrou = 0, saiu = 0
      ;(lancs || []).forEach(l => {
        if (l.natureza === 'entrada') entrou += Number(l.valor)
        if (l.natureza === 'saida')   saiu   += Number(l.valor)
      })

      const saldo        = entrou - saiu
      const taxaPoupanca = entrou > 0 ? Math.round((saldo / entrou) * 100) : 0

      evolucao.push({
        mes:           `${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][m-1]}/${a}`,
        entrou,
        saiu,
        saldo,
        taxa_poupanca: taxaPoupanca,
      })
    }

    const { data: cofres } = await supabaseAdmin
      .from('cofres').select('saldo_atual').eq('user_id', req.userId).eq('ativo', true)
    const patrimonioAtual = (cofres || []).reduce((a, c) => a + Number(c.saldo_atual), 0)

    const ultimo   = evolucao[evolucao.length - 1]
    const tendencia = ultimo?.saldo > 0 ? 'crescendo' : ultimo?.saldo < 0 ? 'caindo' : 'estavel'

    const analise = tendencia === 'crescendo'
      ? `Seu patrimônio está crescendo! Taxa de poupança de ${ultimo?.taxa_poupanca}% este mês.`
      : tendencia === 'caindo'
      ? `Atenção: seus gastos superaram as receitas este mês. Revise as categorias.`
      : 'Suas finanças estão equilibradas este mês.'

    return res.json({
      evolucao,
      patrimonio_atual: patrimonioAtual,
      tendencia,
      analise,
    })
  } catch (err) {
    return res.status(500).json({ erro: 'erro_interno', mensagem: 'Erro ao calcular evolução' })
  }
})

module.exports = router
