'use client'
import React, { useEffect } from 'react'
import {
  IS_DEMO,
  MOCK_COFRES,
  MOCK_LANCAMENTOS,
  MOCK_CATEGORIAS,
  MOCK_METAS,
  MOCK_INVESTIMENTOS,
  MOCK_PARCELAMENTOS,
  MOCK_RECORRENCIAS,
  MOCK_FINANCIAMENTOS,
  MOCK_USER
} from '@/lib/mock-data'
import { formatMoeda } from '@/lib/utils'

// Helpers de ler/escrever no localStorage com inicialização preguiçosa
const read = (key: string) => {
  if (typeof window === 'undefined') return []
  const val = localStorage.getItem(key)
  if (!val) {
    let data: any = []
    if (key === 'finzen_cofres') data = MOCK_COFRES
    else if (key === 'finzen_lancamentos') data = MOCK_LANCAMENTOS
    else if (key === 'finzen_categorias') data = MOCK_CATEGORIAS
    else if (key === 'finzen_metas') data = MOCK_METAS
    else if (key === 'finzen_investimentos') data = MOCK_INVESTIMENTOS
    else if (key === 'finzen_parcelamentos') data = MOCK_PARCELAMENTOS
    else if (key === 'finzen_recorrencias') data = MOCK_RECORRENCIAS
    else if (key === 'finzen_financiamentos') data = MOCK_FINANCIAMENTOS
    localStorage.setItem(key, JSON.stringify(data))
    return data
  }
  return JSON.parse(val)
}

const write = (key: string, data: any) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(data))
  }
}

// 1. Configurar interceptação do fetch global imediatamente ao carregar o arquivo no cliente
if (typeof window !== 'undefined' && IS_DEMO) {
  const originalFetch = window.fetch
  window.fetch = async function (input, init) {
    const urlString = typeof input === 'string' ? input : (input as Request).url
    
    // Extrai o pathname para lidar com URLs absolutas (ex: http://localhost:3000/api/v1/cofres)
    let pathname = urlString
    try {
      if (urlString.startsWith('http://') || urlString.startsWith('https://') || urlString.startsWith('//')) {
        pathname = new URL(urlString, window.location.origin).pathname
      }
    } catch (e) {}

    // Apenas intercepta requisições de API local do Finzen
    if (pathname.startsWith('/api/v1/')) {
      try {
        return await mockApiRouteHandler(pathname, urlString, init)
      } catch (err: any) {
        console.error('Erro no mock da API:', err)
        return new Response(JSON.stringify({ erro: err.message || 'Erro no mock da API' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        })
      }
    }

    return originalFetch(input, init)
  }
}

export default function DemoInitializer() {
  useEffect(() => {
    if (!IS_DEMO) return

    // Garante que o onboarding e chaves básicas estejam populadas
    const initTable = (key: string, defaultData: any) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(defaultData))
      }
    }

    initTable('finzen_cofres', MOCK_COFRES)
    initTable('finzen_lancamentos', MOCK_LANCAMENTOS)
    initTable('finzen_categorias', MOCK_CATEGORIAS)
    initTable('finzen_metas', MOCK_METAS)
    initTable('finzen_investimentos', MOCK_INVESTIMENTOS)
    initTable('finzen_parcelamentos', MOCK_PARCELAMENTOS)
    initTable('finzen_recorrencias', MOCK_RECORRENCIAS)
    initTable('finzen_financiamentos', MOCK_FINANCIAMENTOS)
    initTable('finzen_onboarding', 'true')
  }, [])

  return null
}

// Handler de rotas API simuladas em Client-Side
async function mockApiRouteHandler(pathname: string, originalUrl: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase()
  const parsedUrl = new URL(originalUrl, window.location.origin)
  const query = parsedUrl.searchParams
  const body = init?.body ? JSON.parse(init.body as string) : null

  // Helper para recalcular saldos de cofres com base nos lançamentos
  const recalcularSaldos = () => {
    const cofres = read('finzen_cofres')
    const lancamentos = read('finzen_lancamentos')

    const novosCofres = cofres.map((c: any) => {
      let saldo = c.saldo_inicial || 0

      lancamentos.forEach((l: any) => {
        if (l.natureza === 'entrada' && l.cofre_destino_id === c.id) {
          saldo += l.valor
        } else if (l.natureza === 'saida' && l.cofre_origem_id === c.id) {
          saldo -= l.valor
        } else if (l.natureza === 'transferencia') {
          if (l.cofre_origem_id === c.id) saldo -= l.valor
          if (l.cofre_destino_id === c.id) saldo += l.valor
        }
      })

      return { ...c, saldo_atual: saldo }
    })

    write('finzen_cofres', novosCofres)
  }

  // LÓGICA DE ROTAS
  // ──────────────────────────────────────────────────────────

  // COFRES
  if (pathname === '/api/v1/cofres') {
    const cofres = read('finzen_cofres')
    
    if (method === 'GET') {
      return jsonResponse({ cofres })
    }
    
    if (method === 'POST') {
      const { nome, tipo, saldo_inicial, icone, limite_total, dia_vencimento, dia_fechamento } = body
      const novoCofre: any = {
        id: 'cofre-' + Math.random().toString(36).substring(2, 11),
        user_id: 'demo',
        nome,
        tipo,
        saldo_inicial: saldo_inicial || 0,
        saldo_atual: saldo_inicial || 0,
        cor: tipo === 'cartao' ? '#9B6DFF' : tipo === 'corretora' ? '#00E5A0' : tipo === 'dinheiro' ? '#FFD166' : '#00D4FF',
        icone: icone || (tipo === 'cartao' ? '💳' : tipo === 'corretora' ? '📈' : tipo === 'dinheiro' ? '💵' : '🏦'),
        ativo: true,
        ordem: cofres.length + 1,
        created_at: new Date().toISOString().split('T')[0],
        updated_at: new Date().toISOString().split('T')[0]
      }
      if (tipo === 'cartao') {
        novoCofre.cartao_detalhe = [{
          id: 'det-' + Math.random().toString(36).substring(2, 11),
          cofre_id: novoCofre.id,
          limite_total: limite_total || 5000,
          dia_vencimento: dia_vencimento || 10,
          dia_fechamento: dia_fechamento || 3,
          bandeira: 'Mastercard'
        }]
      }
      
      cofres.push(novoCofre)
      write('finzen_cofres', cofres)
      recalcularSaldos()
      return jsonResponse({ cofre: novoCofre })
    }
    
    if (method === 'PUT') {
      const { id, nome, cor, icone, limite_total, dia_vencimento, dia_fechamento, ordem } = body
      const idx = cofres.findIndex((c: any) => c.id === id)
      if (idx !== -1) {
        const cofre = { ...cofres[idx] }
        if (nome !== undefined) cofre.nome = nome
        if (cor !== undefined) cofre.cor = cor
        if (icone !== undefined) cofre.icone = icone
        if (ordem !== undefined) cofre.ordem = ordem
        
        if (cofre.tipo === 'cartao' && cofre.cartao_detalhe?.[0]) {
          const det = { ...cofre.cartao_detalhe[0] }
          if (limite_total !== undefined) det.limite_total = limite_total
          if (dia_vencimento !== undefined) det.dia_vencimento = dia_vencimento
          if (dia_fechamento !== undefined) det.dia_fechamento = dia_fechamento
          cofre.cartao_detalhe = [det]
        }
        cofre.updated_at = new Date().toISOString().split('T')[0]
        cofres[idx] = cofre
        write('finzen_cofres', cofres)
        recalcularSaldos()
        return jsonResponse({ cofre })
      }
      return jsonResponse({ erro: 'Cofre não encontrado' }, 404)
    }

    if (method === 'DELETE') {
      const id = query.get('id')
      const idx = cofres.findIndex((c: any) => c.id === id)
      if (idx !== -1) {
        cofres[idx].ativo = false
        write('finzen_cofres', cofres)
        return jsonResponse({ sucesso: true })
      }
      return jsonResponse({ erro: 'Cofre não encontrado' }, 404)
    }
  }

  // LANÇAMENTOS
  if (pathname === '/api/v1/lancamentos') {
    const lancamentos = read('finzen_lancamentos')
    const categorias = read('finzen_categorias')
    const cofres = read('finzen_cofres')

    if (method === 'GET') {
      const mes = query.get('mes')
      const ano = query.get('ano')
      const limit = query.get('limit')
      const data_inicio = query.get('data_inicio')
      const data_fim = query.get('data_fim')

      let lista = [...lancamentos]

      if (mes && ano) {
        lista = lista.filter((l: any) => {
          const parts = l.data_lancamento.split('-')
          return parseInt(parts[1]) === parseInt(mes) && parseInt(parts[0]) === parseInt(ano)
        })
      }

      if (data_inicio && data_fim) {
        lista = lista.filter((l: any) => l.data_lancamento >= data_inicio && l.data_lancamento <= data_fim)
      }

      const listaPopulada = lista.map((l: any) => ({
        ...l,
        categoria: categorias.find((c: any) => c.id === l.categoria_id) || null,
        cofre_origem: cofres.find((c: any) => c.id === l.cofre_origem_id) || null,
        cofre_destino: cofres.find((c: any) => c.id === l.cofre_destino_id) || null
      }))

      listaPopulada.sort((a: any, b: any) => b.data_lancamento.localeCompare(a.data_lancamento) || b.id.localeCompare(a.id))

      if (limit) {
        return jsonResponse({ lancamentos: listaPopulada.slice(0, parseInt(limit)) })
      }

      return jsonResponse({ lancamentos: listaPopulada })
    }

    if (method === 'POST') {
      const { descricao, valor, tipo_movimento, natureza, cofre_origem_id, cofre_destino_id, categoria_id, data_lancamento, origem_registro } = body
      const novoLancamento = {
        id: 'l-' + Math.random().toString(36).substring(2, 11),
        user_id: 'demo',
        descricao,
        valor: parseFloat(valor) || 0,
        tipo_movimento,
        natureza,
        cofre_origem_id: cofre_origem_id || null,
        cofre_destino_id: cofre_destino_id || null,
        categoria_id: categoria_id || null,
        data_lancamento: data_lancamento || new Date().toISOString().split('T')[0],
        data_registro: new Date().toISOString().split('T')[0],
        origem_registro: origem_registro || 'manual',
        created_at: new Date().toISOString().split('T')[0],
        categoria: categorias.find((c: any) => c.id === categoria_id) || null
      }

      lancamentos.push(novoLancamento)
      write('finzen_lancamentos', lancamentos)
      recalcularSaldos()
      return jsonResponse({ lancamento: novoLancamento })
    }

    if (method === 'PUT') {
      const { id, descricao, valor, tipo_movimento, natureza, cofre_origem_id, cofre_destino_id, categoria_id, data_lancamento } = body
      const idx = lancamentos.findIndex((l: any) => l.id === id)
      if (idx !== -1) {
        const lanc = { ...lancamentos[idx] }
        if (descricao !== undefined) lanc.descricao = descricao
        if (valor !== undefined) lanc.valor = parseFloat(valor) || 0
        if (tipo_movimento !== undefined) lanc.tipo_movimento = tipo_movimento
        if (natureza !== undefined) lanc.natureza = natureza
        if (cofre_origem_id !== undefined) lanc.cofre_origem_id = cofre_origem_id
        if (cofre_destino_id !== undefined) lanc.cofre_destino_id = cofre_destino_id
        if (categoria_id !== undefined) lanc.categoria_id = categoria_id
        if (data_lancamento !== undefined) lanc.data_lancamento = data_lancamento

        lancamentos[idx] = lanc
        write('finzen_lancamentos', lancamentos)
        recalcularSaldos()

        lanc.categoria = categorias.find((c: any) => c.id === lanc.categoria_id) || null
        return jsonResponse({ lancamento: lanc })
      }
      return jsonResponse({ erro: 'Lançamento não encontrado' }, 404)
    }

    if (method === 'DELETE') {
      const id = query.get('id')
      const filtrado = lancamentos.filter((l: any) => l.id !== id)
      if (filtrado.length !== lancamentos.length) {
        write('finzen_lancamentos', filtrado)
        recalcularSaldos()
        return jsonResponse({ sucesso: true })
      }
      return jsonResponse({ erro: 'Lançamento não encontrado' }, 404)
    }
  }

  // CATEGORIAS
  if (pathname === '/api/v1/categorias') {
    const categorias = read('finzen_categorias')
    if (method === 'GET') {
      return jsonResponse({ categorias })
    }
    if (method === 'POST') {
      const { nome, icone, cor, tipo } = body
      const nova: any = {
        id: 'cat-' + Math.random().toString(36).substring(2, 11),
        nome,
        icone: icone || '📁',
        cor: cor || '#00D4FF',
        tipo: tipo || 'gasto',
        ativo: true,
        user_id: 'demo'
      }
      categorias.push(nova)
      write('finzen_categorias', categorias)
      return jsonResponse({ categoria: nova })
    }
    if (method === 'DELETE') {
      const id = query.get('id')
      const idx = categorias.findIndex((c: any) => c.id === id)
      if (idx !== -1) {
        categorias[idx].ativo = false
        write('finzen_categorias', categorias)
        return jsonResponse({ sucesso: true })
      }
      return jsonResponse({ erro: 'Categoria não encontrada' }, 404)
    }
  }

  // METAS
  if (pathname === '/api/v1/metas') {
    const metas = read('finzen_metas')
    const categorias = read('finzen_categorias')
    if (method === 'GET') {
      return jsonResponse({ metas })
    }
    if (method === 'POST') {
      const { descricao, valor_alvo, valor_atual, tipo, categoria_id } = body
      const nova: any = {
        id: 'm-' + Math.random().toString(36).substring(2, 11),
        descricao,
        valor_alvo: parseFloat(valor_alvo) || 0,
        valor_atual: parseFloat(valor_atual) || 0,
        tipo: tipo || 'economia',
        categoria_id: categoria_id || null,
        ativo: true,
        categoria: categorias.find((c: any) => c.id === categoria_id) || null
      }
      metas.push(nova)
      write('finzen_metas', metas)
      return jsonResponse({ meta: nova })
    }
    if (method === 'DELETE') {
      const id = query.get('id')
      const filtradas = metas.filter((m: any) => m.id !== id)
      write('finzen_metas', filtradas)
      return jsonResponse({ sucesso: true })
    }
  }

  // INVESTIMENTOS
  if (pathname === '/api/v1/investimentos') {
    const investimentos = read('finzen_investimentos')
    const cofres = read('finzen_cofres')
    if (method === 'GET') {
      return jsonResponse({ investimentos })
    }
    if (method === 'POST') {
      const { descricao, rentabilidade_anual, cofre_id, valor_inicial } = body
      const val = parseFloat(valor_inicial) || 0
      const novo: any = {
        id: 'i-' + Math.random().toString(36).substring(2, 11),
        descricao,
        saldo_atual: val,
        rentabilidade_anual: parseFloat(rentabilidade_anual) || 0,
        cofre_id,
        ativo: true,
        cofre: cofres.find((c: any) => c.id === cofre_id) || null,
        aportes: []
      }
      
      if (val > 0) {
        const lancamentos = read('finzen_lancamentos')
        lancamentos.push({
          id: 'l-' + Math.random().toString(36).substring(2, 11),
          user_id: 'demo',
          descricao: `Aporte ${descricao}`,
          valor: val,
          tipo_movimento: 'transferencia',
          natureza: 'transferencia',
          cofre_origem_id: cofre_id,
          cofre_destino_id: 'cofre-4',
          categoria_id: 'cat-7',
          data_lancamento: new Date().toISOString().split('T')[0],
          data_registro: new Date().toISOString().split('T')[0],
          origem_registro: 'manual',
          created_at: new Date().toISOString().split('T')[0]
        })
        write('finzen_lancamentos', lancamentos)
      }

      investimentos.push(novo)
      write('finzen_investimentos', investimentos)
      recalcularSaldos()
      return jsonResponse({ investimento: novo })
    }
    if (method === 'PUT') {
      const { id, valor, cofre_origem_id } = body
      const idx = investimentos.findIndex((i: any) => i.id === id)
      if (idx !== -1) {
        const inv = investimentos[idx]
        const val = parseFloat(valor) || 0
        inv.saldo_atual += val
        
        const lancamentos = read('finzen_lancamentos')
        lancamentos.push({
          id: 'l-' + Math.random().toString(36).substring(2, 11),
          user_id: 'demo',
          descricao: `Aporte adicional: ${inv.descricao}`,
          valor: val,
          tipo_movimento: 'transferencia',
          natureza: 'transferencia',
          cofre_origem_id: cofre_origem_id,
          cofre_destino_id: inv.cofre_id,
          categoria_id: 'cat-7',
          data_lancamento: new Date().toISOString().split('T')[0],
          data_registro: new Date().toISOString().split('T')[0],
          origem_registro: 'manual',
          created_at: new Date().toISOString().split('T')[0]
        })
        write('finzen_lancamentos', lancamentos)
        investimentos[idx] = inv
        write('finzen_investimentos', investimentos)
        recalcularSaldos()
        return jsonResponse({ investimento: inv })
      }
      return jsonResponse({ erro: 'Investimento não encontrado' }, 404)
    }
    if (method === 'DELETE') {
      const id = query.get('id')
      const filtrados = investimentos.filter((i: any) => i.id !== id)
      write('finzen_investimentos', filtrados)
      return jsonResponse({ sucesso: true })
    }
  }

  // PARCELAMENTOS
  if (pathname === '/api/v1/parcelamentos') {
    const parcelamentos = read('finzen_parcelamentos')
    const cofres = read('finzen_cofres')
    const categorias = read('finzen_categorias')

    if (method === 'GET') {
      return jsonResponse({ parcelamentos })
    }

    if (method === 'POST') {
      const { descricao, valor_total, num_parcelas, data_primeira, cofre_id, categoria_id } = body
      const total = parseFloat(valor_total) || 0
      const parc = parseInt(num_parcelas) || 12
      const valor_parcela = parseFloat((total / parc).toFixed(2))

      const novoParc: any = {
        id: 'p-' + Math.random().toString(36).substring(2, 11),
        descricao,
        valor_total: total,
        valor_parcela,
        num_parcelas: parc,
        parcelas_pagas: 1,
        cofre_id,
        categoria_id,
        ativo: true,
        created_at: new Date().toISOString().split('T')[0],
        cofre: cofres.find((c: any) => c.id === cofre_id) || null,
        categoria: categorias.find((c: any) => c.id === categoria_id) || null
      }

      const lancamentos = read('finzen_lancamentos')
      const dataBase = data_primeira || new Date().toISOString().split('T')[0]
      lancamentos.push({
        id: 'l-' + Math.random().toString(36).substring(2, 11),
        user_id: 'demo',
        descricao: `${descricao} (1/${parc})`,
        valor: valor_parcela,
        tipo_movimento: 'credito',
        natureza: 'saida',
        cofre_origem_id: cofre_id,
        cofre_destino_id: null,
        categoria_id,
        data_lancamento: dataBase,
        data_registro: new Date().toISOString().split('T')[0],
        origem_registro: 'parcelamento',
        created_at: new Date().toISOString().split('T')[0]
      })

      parcelamentos.push(novoParc)
      write('finzen_parcelamentos', parcelamentos)
      write('finzen_lancamentos', lancamentos)
      recalcularSaldos()
      return jsonResponse({ parcelamento: novoParc })
    }

    if (method === 'DELETE') {
      const id = query.get('id')
      const filtrados = parcelamentos.filter((p: any) => p.id !== id)
      write('finzen_parcelamentos', filtrados)
      return jsonResponse({ sucesso: true })
    }
  }

  // RECORRÊNCIAS
  if (pathname === '/api/v1/recorrencias') {
    const recorrencias = read('finzen_recorrencias')
    const cofres = read('finzen_cofres')
    const categorias = read('finzen_categorias')

    if (method === 'GET') {
      return jsonResponse({ recorrencias })
    }

    if (method === 'POST') {
      const { descricao, valor, natureza, tipo_movimento, dia_vencimento, cofre_origem_id, cofre_destino_id, categoria_id } = body
      const hoje = new Date()
      const mes = String(hoje.getMonth() + 1).padStart(2, '0')
      const ano = hoje.getFullYear()

      const nova: any = {
        id: 'r-' + Math.random().toString(36).substring(2, 11),
        descricao,
        valor: parseFloat(valor) || 0,
        natureza,
        tipo_movimento,
        dia_vencimento: parseInt(dia_vencimento) || 5,
        proxima_data: `${ano}-${mes}-${String(dia_vencimento || 5).padStart(2, '0')}`,
        cofre_origem_id: cofre_origem_id || null,
        cofre_destino_id: cofre_destino_id || null,
        categoria_id: categoria_id || null,
        ativo: true,
        cofre_origem: cofres.find((c: any) => c.id === cofre_origem_id) || null,
        cofre_destino: cofres.find((c: any) => c.id === cofre_destino_id) || null,
        categoria: categorias.find((c: any) => c.id === categoria_id) || null
      }

      recorrencias.push(nova)
      write('finzen_recorrencias', recorrencias)
      return jsonResponse({ recorrencia: nova })
    }

    if (method === 'PUT') {
      const { id, descricao, valor, natureza, tipo_movimento, dia_vencimento, cofre_origem_id, cofre_destino_id, categoria_id } = body
      const idx = recorrencias.findIndex((r: any) => r.id === id)
      if (idx !== -1) {
        const r = { ...recorrencias[idx] }
        if (descricao !== undefined) r.descricao = descricao
        if (valor !== undefined) r.valor = parseFloat(valor) || 0
        if (natureza !== undefined) r.natureza = natureza
        if (tipo_movimento !== undefined) r.tipo_movimento = tipo_movimento
        if (dia_vencimento !== undefined) r.dia_vencimento = parseInt(dia_vencimento)
        if (cofre_origem_id !== undefined) r.cofre_origem_id = cofre_origem_id
        if (cofre_destino_id !== undefined) r.cofre_destino_id = cofre_destino_id
        if (categoria_id !== undefined) r.categoria_id = categoria_id

        recorrencias[idx] = r
        write('finzen_recorrencias', recorrencias)
        return jsonResponse({ recorrencia: r })
      }
      return jsonResponse({ erro: 'Recorrência não encontrada' }, 404)
    }

    if (method === 'PATCH') {
      const { id } = body
      const idx = recorrencias.findIndex((r: any) => r.id === id)
      if (idx !== -1) {
        const rec = recorrencias[idx]
        
        const lancamentos = read('finzen_lancamentos')
        const novoLanc = {
          id: 'l-' + Math.random().toString(36).substring(2, 11),
          user_id: 'demo',
          descricao: rec.descricao,
          valor: rec.valor,
          tipo_movimento: rec.tipo_movimento,
          natureza: rec.natureza,
          cofre_origem_id: rec.cofre_origem_id,
          cofre_destino_id: rec.cofre_destino_id,
          categoria_id: rec.categoria_id,
          data_lancamento: rec.proxima_data,
          data_registro: new Date().toISOString().split('T')[0],
          origem_registro: 'recorrencia',
          created_at: new Date().toISOString().split('T')[0]
        }
        lancamentos.push(novoLanc)
        write('finzen_lancamentos', lancamentos)

        const dataBase = new Date(rec.proxima_data + 'T00:00:00')
        dataBase.setMonth(dataBase.getMonth() + 1)
        rec.proxima_data = dataBase.toISOString().split('T')[0]
        
        recorrencias[idx] = rec
        write('finzen_recorrencias', recorrencias)
        recalcularSaldos()
        return jsonResponse({ recorrencia: rec })
      }
      return jsonResponse({ erro: 'Recorrência não encontrada' }, 404)
    }

    if (method === 'DELETE') {
      const id = query.get('id')
      const filtrados = recorrencias.filter((r: any) => r.id !== id)
      write('finzen_recorrencias', filtrados)
      return jsonResponse({ sucesso: true })
    }
  }

  // FATURA
  if (pathname === '/api/v1/fatura') {
    const cofre_id = query.get('cofre_id')
    const mes = query.get('mes')
    const ano = query.get('ano')

    const lancamentos = read('finzen_lancamentos')
    const categorias = read('finzen_categorias')
    const cofres = read('finzen_cofres')

    let lista = lancamentos.filter((l: any) => l.cofre_origem_id === cofre_id && l.tipo_movimento === 'credito')

    if (mes && ano) {
      const parsedMes = parseInt(mes)
      const parsedAno = parseInt(ano)
      lista = lista.filter((l: any) => {
        const parts = l.data_lancamento.split('-')
        return parseInt(parts[1]) === parsedMes && parseInt(parts[0]) === parsedAno
      })
    }

    const listaPopulada = lista.map((l: any) => ({
      ...l,
      categoria: categorias.find((c: any) => c.id === l.categoria_id) || null,
      cofre_origem: cofres.find((c: any) => c.id === l.cofre_origem_id) || null
    }))

    return jsonResponse({ lancamentos: listaPopulada })
  }

  // FINANCIAMENTOS
  if (pathname === '/api/v1/financiamentos') {
    const financiamentos = read('finzen_financiamentos')
    const cofres = read('finzen_cofres')

    if (method === 'GET') {
      return jsonResponse({ financiamentos })
    }

    if (method === 'POST') {
      const { descricao, valor_total, valor_parcela, num_parcelas_total, dia_vencimento, taxa_juros, cofre_id } = body
      const novo: any = {
        id: 'f-' + Math.random().toString(36).substring(2, 11),
        descricao,
        valor_total: parseFloat(valor_total) || 0,
        valor_financiado: parseFloat(valor_total) || 0,
        valor_parcela: parseFloat(valor_parcela) || 0,
        num_parcelas: parseInt(num_parcelas_total) || 360,
        parcelas_pagas: 0,
        dia_vencimento: parseInt(dia_vencimento) || 10,
        taxa_juros: parseFloat(taxa_juros) || 0,
        cofre_id,
        ativo: true,
        created_at: new Date().toISOString().split('T')[0],
        cofre: cofres.find((c: any) => c.id === cofre_id) || null
      }
      financiamentos.push(novo)
      write('finzen_financiamentos', financiamentos)
      return jsonResponse({ financiamento: novo })
    }

    if (method === 'PUT') {
      const { id, registrar_pagamento } = body
      const idx = financiamentos.findIndex((f: any) => f.id === id)
      if (idx !== -1 && registrar_pagamento) {
        const fin = financiamentos[idx]
        fin.parcelas_pagas += 1

        const lancamentos = read('finzen_lancamentos')
        lancamentos.push({
          id: 'l-' + Math.random().toString(36).substring(2, 11),
          user_id: 'demo',
          descricao: `Parc. ${fin.parcelas_pagas}/${fin.num_parcelas} - ${fin.descricao}`,
          valor: fin.valor_parcela,
          tipo_movimento: 'debito',
          natureza: 'saida',
          cofre_origem_id: fin.cofre_id,
          cofre_destino_id: null,
          categoria_id: 'cat-3',
          data_lancamento: new Date().toISOString().split('T')[0],
          data_registro: new Date().toISOString().split('T')[0],
          origem_registro: 'manual',
          created_at: new Date().toISOString().split('T')[0]
        })
        write('finzen_lancamentos', lancamentos)
        financiamentos[idx] = fin
        write('finzen_financiamentos', financiamentos)
        recalcularSaldos()
        return jsonResponse({ financiamento: fin })
      }
      return jsonResponse({ erro: 'Financiamento não encontrado' }, 404)
    }

    if (method === 'DELETE') {
      const id = query.get('id')
      const filtrados = financiamentos.filter((f: any) => f.id !== id)
      write('finzen_financiamentos', filtrados)
      return jsonResponse({ sucesso: true })
    }
  }

  // DASHBOARD
  if (pathname === '/api/v1/dashboard') {
    const recorrencias = read('finzen_recorrencias')
    
    const previsaoGastosRestantes = recorrencias
      .filter((r: any) => r.natureza === 'saida')
      .reduce((a: number, r: any) => a + r.valor, 0)

    return jsonResponse({
      variacaoReceitas: 4.8,
      variacaoGastos: -2.3,
      previsaoGastosRestantes
    })
  }

  // ONBOARDING
  if (pathname === '/api/v1/onboarding') {
    if (method === 'GET') {
      const status = typeof window !== 'undefined' ? localStorage.getItem('finzen_onboarding') === 'true' : true
      return jsonResponse({ concluido: status })
    }
    if (method === 'POST') {
      if (typeof window !== 'undefined') {
        localStorage.setItem('finzen_onboarding', 'true')
      }
      return jsonResponse({ concluido: true })
    }
  }

  // IA CHAT & INTERPRETAR
  if (pathname === '/api/v1/ia/interpretar') {
    const { mensagem, cofres, categorias } = body
    const msg = mensagem.toLowerCase()
    
    let valor = 0
    const matchValor = msg.match(/(\d+(?:[.,]\d{2})?)/)
    if (matchValor) {
      valor = parseFloat(matchValor[1].replace(',', '.'))
    }

    let tipo_movimento = 'debito'
    if (msg.includes('crédito') || msg.includes('credito')) tipo_movimento = 'credito'
    else if (msg.includes('pix')) tipo_movimento = 'pix'
    else if (msg.includes('dinheiro')) tipo_movimento = 'dinheiro'

    let natureza = 'saida'
    if (msg.includes('recebi') || msg.includes('ganhei') || msg.includes('salário') || msg.includes('salario') || msg.includes('freelance') || msg.includes('entrada')) {
      natureza = 'entrada'
      tipo_movimento = 'receita'
    }

    let categoria_id = 'cat-1'
    if (msg.includes('uber') || msg.includes('táxi') || msg.includes('transporte') || msg.includes('gasolina') || msg.includes('combustivel')) categoria_id = 'cat-2'
    else if (msg.includes('aluguel') || msg.includes('condominio') || msg.includes('casa') || msg.includes('moradia')) categoria_id = 'cat-3'
    else if (msg.includes('farmacia') || msg.includes('remedio') || msg.includes('médico') || msg.includes('saude')) categoria_id = 'cat-4'
    else if (msg.includes('netflix') || msg.includes('cinema') || msg.includes('lazer') || msg.includes('spotify') || msg.includes('ifood') || msg.includes('hamburguer') || msg.includes('pizza')) categoria_id = 'cat-5'
    else if (msg.includes('curso') || msg.includes('livro') || msg.includes('escola') || msg.includes('faculdade')) categoria_id = 'cat-6'
    else if (msg.includes('salário') || msg.includes('salario')) categoria_id = 'cat-7'
    else if (msg.includes('freelance') || msg.includes('projeto')) categoria_id = 'cat-8'

    let descricao = natureza === 'entrada' ? 'Receita por IA' : 'Gasto por IA'
    const cleanDesc = msg.replace(/gastei|recebi|comprei|paguei|adiciona|lança|salário|salario|freelance/gi, '').replace(/\d+/g, '').replace(/reais|real/gi, '').replace(/no debito|no débito|no credito|no crédito|via pix|em dinheiro/gi, '').trim()
    if (cleanDesc.length > 2) {
      descricao = cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1)
    }

    const cofreOrigemId = natureza === 'saida' ? (cofres.find((c: any) => c.tipo === (tipo_movimento === 'credito' ? 'cartao' : 'banco'))?.id || cofres[0]?.id) : null
    const cofreDestinoId = natureza === 'entrada' ? (cofres.find((c: any) => c.tipo === 'banco')?.id || cofres[0]?.id) : null

    let num_parcelas: number | null = null
    let status = 'completo'
    const matchParc = msg.match(/(\d+)\s*x/i)
    if (matchParc) {
      num_parcelas = parseInt(matchParc[1])
      status = 'parcelamento'
    }

    const recMsg = msg.includes('todo mês') || msg.includes('todo mes') || msg.includes('recorrente') || msg.includes('mensal')
    if (recMsg) {
      status = 'recorrencia'
    }

    const resLanc = {
      descricao,
      valor,
      tipo_movimento,
      natureza,
      cofre_origem_id: cofreOrigemId,
      cofre_destino_id: cofreDestinoId,
      categoria_id,
      data_lancamento: new Date().toISOString().split('T')[0],
      num_parcelas,
      valor_parcela: num_parcelas ? parseFloat((valor / num_parcelas).toFixed(2)) : null,
      dia_vencimento: 10
    }

    const resText = status === 'parcelamento'
      ? `Entendi! Você quer registrar uma compra parcelada de R$ ${valor} em ${num_parcelas} vezes no cartão?`
      : status === 'recorrencia'
      ? `Legal! Você quer registrar uma recorrência mensal de R$ ${valor} para "${descricao}"?`
      : `Entendi! Registrei o lançamento de R$ ${valor} para "${descricao}" no cofre ${cofres.find((c: any) => c.id === (cofreOrigemId || cofreDestinoId))?.nome || 'principal'}. Confirma?`

    return jsonResponse({
      status,
      mensagem_ia: resText,
      lancamento: resLanc
    })
  }

  if (pathname === '/api/v1/ia/chat') {
    const { mensagem } = body
    const msg = mensagem.toLowerCase()
    
    const cofres = read('finzen_cofres')
    const lancamentos = read('finzen_lancamentos')
    
    let resposta = 'Olá! Sou o Assistente IA do Finzen. Como estou rodando em modo demonstração local, posso te ajudar a entender seus gastos com simulações. Pergunte sobre seu patrimônio ou seus gastos!'

    if (msg.includes('gastei') || msg.includes('gasto') || msg.includes('despesa')) {
      const totalGastos = lancamentos
        .filter((l: any) => l.natureza === 'saida')
        .reduce((a: number, l: any) => a + l.valor, 0)
      resposta = `Você gastou um total de ${formatMoeda(totalGastos)} nas suas contas simuladas até o momento.`
    } else if (msg.includes('patrimônio') || msg.includes('patrimonio') || msg.includes('saldo') || msg.includes('dinheiro')) {
      const patrimônio = cofres.reduce((a: number, c: any) => a + c.saldo_atual, 0)
      resposta = `Seu patrimônio líquido total somando todos os seus cofres simulados é de ${formatMoeda(patrimônio)}.`
    } else if (msg.includes('azul') || msg.includes('sobra') || msg.includes('economize')) {
      const totalReceitas = lancamentos
        .filter((l: any) => l.natureza === 'entrada')
        .reduce((a: number, l: any) => a + l.valor, 0)
      const totalGastos = lancamentos
        .filter((l: any) => l.natureza === 'saida')
        .reduce((a: number, l: any) => a + l.valor, 0)
      const balanco = totalReceitas - totalGastos
      if (balanco > 0) {
        resposta = `Sim! Suas receitas (${formatMoeda(totalReceitas)}) superam seus gastos (${formatMoeda(totalGastos)}), deixando você no azul com um saldo positivo de ${formatMoeda(balanco)}! 🚀`
      } else {
        resposta = `No momento o seu saldo simulado do mês está negativo em ${formatMoeda(Math.abs(balanco))}. Reduzir despesas com lazer ou alimentação pode te ajudar a voltar para o azul! 💡`
      }
    }

    return jsonResponse({ resposta })
  }

  // NOTIFICAÇÕES
  if (pathname === '/api/v1/notificacoes') {
    return jsonResponse({
      notificacoes: [
        { titulo: 'Fatura fechando', mensagem: 'Sua fatura do cartão Nubank Gold fecha em 3 dias.', urgente: true },
        { titulo: 'Meta alcançada', mensagem: 'Parabéns! Você atingiu 80% da sua meta de Viagem!', urgente: false }
      ]
    })
  }

  // RELATÓRIOS
  if (pathname === '/api/v1/relatorios') {
    const lancamentos = read('finzen_lancamentos')
    const cofres = read('finzen_cofres')
    const categorias = read('finzen_categorias')
    
    const lancPopulados = lancamentos.map((l: any) => ({
      ...l,
      categoria: categorias.find((c: any) => c.id === l.categoria_id) || null,
      cofre_origem: cofres.find((c: any) => c.id === l.cofre_origem_id) || null
    }))

    return jsonResponse({
      lancamentos: lancPopulados,
      cofres,
      categorias
    })
  }

  // PERFIL
  if (pathname === '/api/v1/perfil') {
    if (method === 'GET') {
      return jsonResponse({
        perfil: MOCK_USER
      })
    }
    if (method === 'PUT') {
      const { nome } = body
      return jsonResponse({
        perfil: { id: 'demo', nome: nome || 'Demo User', email: 'demo@finzen.app' }
      })
    }
  }

  // CASAL
  if (pathname === '/api/v1/casal') {
    if (method === 'GET') {
      return jsonResponse({ parceiro: null })
    }
    if (method === 'POST') {
      return jsonResponse({ parceiro: { nome: 'Parceiro Demo', email: body.email_parceiro } })
    }
    if (method === 'DELETE') {
      return jsonResponse({ sucesso: true })
    }
  }

  return jsonResponse({ erro: 'Rota do Mock não implementada' }, 404)
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}
