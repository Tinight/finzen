import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { rateLimit, LIMITS } from '@/lib/rateLimit'

const SELECT_LANCAMENTO = `
  *,
  cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone),
  cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone),
  categoria:categorias(id,nome,icone,cor)
`

// GET /api/v1/lancamentos?mes=5&ano=2026&limit=100
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const mes = searchParams.get('mes')
  const ano = searchParams.get('ano')
  const data_inicio = searchParams.get('data_inicio')
  const data_fim = searchParams.get('data_fim')
  const limit = parseInt(searchParams.get('limit') || '100')

  let query = supabase
    .from('lancamentos')
    .select(SELECT_LANCAMENTO)
    .order('data_lancamento', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (mes && ano) {
    const mesN = parseInt(mes)
    const anoN = parseInt(ano)
    const inicio = `${anoN}-${String(mesN).padStart(2, '0')}-01`
    const fimDate = new Date(anoN, mesN, 0)
    const fim = `${anoN}-${String(mesN).padStart(2, '0')}-${String(fimDate.getDate()).padStart(2, '0')}`
    query = query.gte('data_lancamento', inicio).lte('data_lancamento', fim)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ lancamentos: data || [] })
}

// POST /api/v1/lancamentos
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const {
    descricao, valor, tipo_movimento, natureza,
    cofre_origem_id, cofre_destino_id, categoria_id,
    data_lancamento, observacao, origem_registro,
  } = body

  if (!descricao || !valor || !tipo_movimento || !natureza) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const { data: lancamento, error } = await supabase
    .from('lancamentos')
    .insert({
      user_id: user.id,
      descricao,
      valor: Number(valor),
      tipo_movimento,
      natureza,
      cofre_origem_id: cofre_origem_id || null,
      cofre_destino_id: cofre_destino_id || null,
      categoria_id: categoria_id || null,
      data_lancamento: data_lancamento || new Date().toISOString().split('T')[0],
      observacao: observacao || null,
      origem_registro: origem_registro || 'app',
    })
    .select(SELECT_LANCAMENTO)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ lancamento })
}

// PUT /api/v1/lancamentos — editar
export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { id, descricao, valor, tipo_movimento, natureza, cofre_origem_id, cofre_destino_id, categoria_id, data_lancamento, observacao } = body

  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { data: lancamento, error } = await supabase
    .from('lancamentos')
    .update({
      descricao, valor: Number(valor), tipo_movimento, natureza,
      cofre_origem_id: cofre_origem_id || null,
      cofre_destino_id: cofre_destino_id || null,
      categoria_id: categoria_id || null,
      data_lancamento, observacao: observacao || null,
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select(SELECT_LANCAMENTO)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ lancamento })
}

// DELETE /api/v1/lancamentos?id=xxx
export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { error } = await supabase
    .from('lancamentos')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
