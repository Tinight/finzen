import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })
  const { data: perfil } = await supabase.from('users').select('onboarding_concluido').eq('id', user.id).single()
  return NextResponse.json({ concluido: perfil?.onboarding_concluido ?? false })
}

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })
  await supabase.from('users').update({ onboarding_concluido: true }).eq('id', user.id)
  return NextResponse.json({ ok: true })
}
