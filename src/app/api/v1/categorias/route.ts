import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 30

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase.from('categorias').select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`).order('tipo').order('nome')
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ categorias: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { nome, icone, cor, tipo } = await request.json()
  if (!nome || !tipo) return NextResponse.json({ erro: 'Nome e tipo obrigatórios' }, { status: 400 })

  const { data, error } = await supabase.from('categorias').insert({
    user_id: user.id, nome, icone: icone || '📦', cor: cor || '#64748B', tipo, ativo: true,
  }).select().single()
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ categoria: data })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  const { error } = await supabase.from('categorias').delete().eq('id', id).eq('user_id', user.id)
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
