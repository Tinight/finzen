import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('investimentos')
    .select('*, cofre:cofres(id,nome,cor,icone), aportes(*)')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .order('saldo_atual', { ascending: false })

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ investimentos: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { nome, ticker, tipo, cofre_id, valor_aporte, quantidade, preco_unitario } = body

  if (!nome || !tipo || !cofre_id || !valor_aporte) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const valor = Number(valor_aporte)

  // Cria o investimento
  const { data: inv, error: errInv } = await supabase
    .from('investimentos')
    .insert({
      user_id: user.id,
      cofre_id,
      nome,
      ticker: ticker || null,
      tipo,
      quantidade: quantidade ? Number(quantidade) : 0,
      preco_medio: preco_unitario ? Number(preco_unitario) : null,
      saldo_atual: valor,
      saldo_aportado: valor,
      ativo: true,
    })
    .select('*, cofre:cofres(id,nome,cor,icone)')
    .single()

  if (errInv) return NextResponse.json({ erro: errInv.message }, { status: 400 })

  // Cria lançamento de saída do cofre de origem
  const { data: lancamento } = await supabase
    .from('lancamentos')
    .insert({
      user_id: user.id,
      descricao: `Aporte — ${nome}`,
      valor,
      tipo_movimento: 'investimento',
      natureza: 'saida',
      cofre_origem_id: cofre_id,
      data_lancamento: new Date().toISOString().split('T')[0],
      origem_registro: 'app',
    })
    .select()
    .single()

  // Registra aporte
  await supabase.from('aportes').insert({
    user_id: user.id,
    investimento_id: inv.id,
    lancamento_id: lancamento?.id || null,
    cofre_origem_id: cofre_id,
    valor,
    quantidade: quantidade ? Number(quantidade) : null,
    preco_unitario: preco_unitario ? Number(preco_unitario) : null,
    data_aporte: new Date().toISOString().split('T')[0],
  })

  return NextResponse.json({ investimento: inv })
}

// Aporte em investimento existente
export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { id, valor_aporte, quantidade, preco_unitario, cofre_origem_id } = body
  if (!id || !valor_aporte || !cofre_origem_id) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const valor = Number(valor_aporte)

  // Busca investimento atual
  const { data: inv } = await supabase.from('investimentos').select('*').eq('id', id).single()
  if (!inv) return NextResponse.json({ erro: 'Investimento não encontrado' }, { status: 404 })

  const novoSaldo = inv.saldo_atual + valor
  const novoAportado = inv.saldo_aportado + valor
  const novaQtd = quantidade ? inv.quantidade + Number(quantidade) : inv.quantidade

  // Atualiza investimento
  const { data: updated, error } = await supabase
    .from('investimentos')
    .update({ saldo_atual: novoSaldo, saldo_aportado: novoAportado, quantidade: novaQtd })
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*, cofre:cofres(id,nome,cor,icone), aportes(*)')
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

  // Cria lançamento de saída
  const { data: lancamento } = await supabase.from('lancamentos').insert({
    user_id: user.id,
    descricao: `Aporte — ${inv.nome}`,
    valor,
    tipo_movimento: 'investimento',
    natureza: 'saida',
    cofre_origem_id,
    data_lancamento: new Date().toISOString().split('T')[0],
    origem_registro: 'app',
  }).select().single()

  await supabase.from('aportes').insert({
    user_id: user.id,
    investimento_id: id,
    lancamento_id: lancamento?.id || null,
    cofre_origem_id,
    valor,
    quantidade: quantidade ? Number(quantidade) : null,
    preco_unitario: preco_unitario ? Number(preco_unitario) : null,
    data_aporte: new Date().toISOString().split('T')[0],
  })

  return NextResponse.json({ investimento: updated })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { error } = await supabase
    .from('investimentos')
    .update({ ativo: false })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
