import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const SELECT = `*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('recorrencias')
    .select(SELECT)
    .eq('user_id', user.id)
    .order('dia_vencimento')

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ recorrencias: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { descricao, valor, tipo_movimento, natureza, cofre_origem_id, cofre_destino_id, categoria_id, dia_vencimento } = body

  if (!descricao || !valor || !tipo_movimento || !natureza || !dia_vencimento) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  // Calcula próxima data com base no dia de vencimento
  const hoje = new Date()
  const proximaData = new Date(hoje.getFullYear(), hoje.getMonth(), Number(dia_vencimento))
  if (proximaData <= hoje) proximaData.setMonth(proximaData.getMonth() + 1)

  const { data: recorrencia, error } = await supabase
    .from('recorrencias')
    .insert({
      user_id: user.id,
      descricao,
      valor: Number(valor),
      tipo_movimento,
      natureza,
      cofre_origem_id: cofre_origem_id || null,
      cofre_destino_id: cofre_destino_id || null,
      categoria_id: categoria_id || null,
      dia_vencimento: Number(dia_vencimento),
      ativo: true,
      proxima_data: proximaData.toISOString().split('T')[0],
    })
    .select(SELECT)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ recorrencia })
}

export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { id, ativo, ...rest } = body
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { data: recorrencia, error } = await supabase
    .from('recorrencias')
    .update({ ...rest, ativo })
    .eq('id', id)
    .eq('user_id', user.id)
    .select(SELECT)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ recorrencia })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { error } = await supabase.from('recorrencias').delete().eq('id', id).eq('user_id', user.id)
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}

// POST /api/v1/recorrencias/executar — lança a recorrência manualmente
export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { id } = await request.json()
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { data: rec } = await supabase.from('recorrencias').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!rec) return NextResponse.json({ erro: 'Recorrência não encontrada' }, { status: 404 })

  // Cria o lançamento
  const { data: lancamento, error } = await supabase.from('lancamentos').insert({
    user_id: user.id,
    descricao: rec.descricao,
    valor: rec.valor,
    tipo_movimento: rec.tipo_movimento,
    natureza: rec.natureza,
    cofre_origem_id: rec.cofre_origem_id,
    cofre_destino_id: rec.cofre_destino_id,
    categoria_id: rec.categoria_id,
    data_lancamento: new Date().toISOString().split('T')[0],
    origem_registro: 'recorrencia',
  }).select('*').single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

  // Atualiza a próxima data
  const proxima = new Date(rec.proxima_data + 'T12:00:00')
  proxima.setMonth(proxima.getMonth() + 1)
  await supabase.from('recorrencias').update({ proxima_data: proxima.toISOString().split('T')[0] }).eq('id', id)

  return NextResponse.json({ lancamento })
}
