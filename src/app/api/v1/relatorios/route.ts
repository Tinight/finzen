import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const hoje = new Date()
  const seisAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
  const inicio = seisAtras.toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('lancamentos')
    .select('id,valor,natureza,tipo_movimento,data_lancamento,categoria_id,categoria:categorias(id,nome,icone,cor),cofre_origem:cofres!cofre_origem_id(id,nome,tipo)')
    .eq('user_id', user.id)
    .gte('data_lancamento', inicio)
    .order('data_lancamento', { ascending: true })

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

  const lancamentos = (data || []).map((l: any) => ({
    ...l,
    categoria: Array.isArray(l.categoria) ? l.categoria[0] ?? null : l.categoria,
    cofre_origem: Array.isArray(l.cofre_origem) ? l.cofre_origem[0] ?? null : l.cofre_origem,
  }))

  return NextResponse.json({ lancamentos })
}
