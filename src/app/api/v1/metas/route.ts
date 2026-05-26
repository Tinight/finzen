import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('metas')
    .select('*, categoria:categorias(id,nome,icone,cor)')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ metas: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { tipo, descricao, valor_meta, periodo, data_inicio, data_fim, categoria_id } = body

  if (!tipo || !descricao || !valor_meta || !periodo || !data_inicio) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const { data: meta, error } = await supabase
    .from('metas')
    .insert({
      user_id: user.id,
      tipo, descricao,
      valor_meta: Number(valor_meta),
      periodo, data_inicio,
      data_fim: data_fim || null,
      categoria_id: categoria_id || null,
      ativo: true,
    })
    .select('*, categoria:categorias(id,nome,icone,cor)')
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ meta })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { error } = await supabase
    .from('metas')
    .update({ ativo: false })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
