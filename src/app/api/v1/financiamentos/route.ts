import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const SELECT = `*, cofre:cofres(id,nome,tipo,cor,icone)`

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase.from('financiamentos').select(SELECT).eq('user_id', user.id).eq('ativo', true).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ financiamentos: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { descricao, valor_total, saldo_devedor, valor_parcela, num_parcelas_total, dia_vencimento, taxa_juros, cofre_id } = body

  if (!descricao || !valor_total || !valor_parcela || !num_parcelas_total || !dia_vencimento || !cofre_id)
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })

  const { data, error } = await supabase.from('financiamentos').insert({
    user_id: user.id, descricao,
    valor_total: Number(valor_total),
    saldo_devedor: Number(saldo_devedor || valor_total),
    valor_parcela: Number(valor_parcela),
    num_parcelas_total: Number(num_parcelas_total),
    num_parcelas_pagas: 0,
    dia_vencimento: Number(dia_vencimento),
    taxa_juros: taxa_juros ? Number(taxa_juros) : null,
    cofre_id, ativo: true,
  }).select(SELECT).single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ financiamento: data })
}

export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { id, registrar_pagamento } = await request.json()
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { data: fin } = await supabase.from('financiamentos').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!fin) return NextResponse.json({ erro: 'não encontrado' }, { status: 404 })

  if (registrar_pagamento) {
    const novasPagas = fin.num_parcelas_pagas + 1
    const novoSaldo = Math.max(0, fin.saldo_devedor - fin.valor_parcela)
    const finalizado = novasPagas >= fin.num_parcelas_total

    const { data, error } = await supabase.from('financiamentos')
      .update({ num_parcelas_pagas: novasPagas, saldo_devedor: novoSaldo, ativo: !finalizado })
      .eq('id', id).select(SELECT).single()

    if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

    // Lança o pagamento como saída
    await supabase.from('lancamentos').insert({
      user_id: user.id, descricao: `${fin.descricao} — parcela ${novasPagas}/${fin.num_parcelas_total}`,
      valor: fin.valor_parcela, tipo_movimento: 'debito', natureza: 'saida',
      cofre_origem_id: fin.cofre_id,
      data_lancamento: new Date().toISOString().split('T')[0],
      origem_registro: 'financiamento',
    })

    return NextResponse.json({ financiamento: data })
  }

  return NextResponse.json({ erro: 'ação não reconhecida' }, { status: 400 })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  await supabase.from('financiamentos').update({ ativo: false }).eq('id', id).eq('user_id', user.id)
  return NextResponse.json({ ok: true })
}
