import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Listar cofres
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('cofres')
    .select('*, cartao_detalhe:cartoes_detalhe(*)')
    .eq('ativo', true)
    .order('ordem', { ascending: true })

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ cofres: data || [] })
}

// Criar cofre
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { nome, tipo, saldo_inicial, cor, icone, limite_total, dia_vencimento, dia_fechamento, bandeira } = body

  if (!nome || !tipo) {
    return NextResponse.json({ erro: 'Nome e tipo são obrigatórios' }, { status: 400 })
  }

  const saldo = Number(saldo_inicial) || 0

  const { data: cofre, error } = await supabase
    .from('cofres')
    .insert({
      user_id: user.id,
      nome,
      tipo,
      saldo_atual: saldo,
      saldo_inicial: saldo,
      cor: cor || '#38BDF8',
      icone: icone || '🏦',
      ativo: true,
      ordem: 0,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

  // Se for cartão, salva os detalhes
  if (tipo === 'cartao' && limite_total) {
    await supabase.from('cartoes_detalhe').insert({
      cofre_id: cofre.id,
      limite_total: Number(limite_total),
      dia_vencimento: Number(dia_vencimento) || 1,
      dia_fechamento: Number(dia_fechamento) || 1,
      bandeira: bandeira || null,
    })
  }

  return NextResponse.json({ cofre })
}
