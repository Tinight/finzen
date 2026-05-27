import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data } = await supabase.from('users').select('*').eq('id', user.id).single()
  return NextResponse.json({ perfil: data })
}

export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { nome } = await request.json()
  const { data, error } = await supabase.from('users').update({ nome, updated_at: new Date().toISOString() }).eq('id', user.id).select().single()
  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ perfil: data })
}
