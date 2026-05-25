import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('categorias')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .eq('ativo', true)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ categorias: data || [] })
}
