import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  // Busca vínculos aceitos
  const { data: vinculos } = await supabase
    .from('vinculos')
    .select('*, parceiro:users!parceiro_id(id,nome,email), solicitante:users!user_id(id,nome,email)')
    .or(`user_id.eq.${user.id},parceiro_id.eq.${user.id}`)
    .eq('status', 'aceito')

  if (!vinculos || vinculos.length === 0) {
    // Busca pendentes também
    const { data: pendentes } = await supabase.from('vinculos').select('*, parceiro:users!parceiro_id(id,nome,email), solicitante:users!user_id(id,nome,email)')
      .or(`user_id.eq.${user.id},parceiro_id.eq.${user.id}`)
    return NextResponse.json({ vinculo: null, pendentes: pendentes || [] })
  }

  const vinculo = vinculos[0]
  const parceiroId = vinculo.user_id === user.id ? vinculo.parceiro_id : vinculo.user_id

  // Busca dados do parceiro
  const hoje = new Date()
  const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`

  const inicioHist = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1).toISOString().split('T')[0]

  const [cofresRes, lancRes, lancHistRes] = await Promise.all([
    supabase.from('cofres').select('id,nome,tipo,saldo_atual,cor,icone').eq('user_id', parceiroId).eq('ativo', true),
    supabase.from('lancamentos').select('valor,natureza,categoria_id,categoria:categorias(nome,icone)').eq('user_id', parceiroId).gte('data_lancamento', inicioMes),
    supabase.from('lancamentos').select('valor,natureza,data_lancamento').eq('user_id', parceiroId).gte('data_lancamento', inicioHist),
  ])

  // Calcular histórico mensal real do parceiro
  const patrimonioAtual = (cofresRes.data || []).reduce((a: number, c: any) => a + c.saldo_atual, 0)
  const lancHist = lancHistRes.data || []
  const porMes: Record<string, number> = {}
  for (const l of lancHist) {
    const [a, m] = l.data_lancamento.split('-')
    const key = `${a}-${m}`
    porMes[key] = (porMes[key] || 0) + (l.natureza === 'entrada' ? l.valor : l.natureza === 'saida' ? -l.valor : 0)
  }
  const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  let patrimonioAcum = patrimonioAtual
  const historicoMeses = Object.keys(porMes).sort().reverse().slice(0, 6).reverse().map(key => {
    const [a, m] = key.split('-')
    const label = `${mesesNomes[parseInt(m) - 1]}/${a.slice(2)}`
    patrimonioAcum -= porMes[key]
    return { label, patrimonio: Math.round(patrimonioAcum + porMes[key]) }
  })

  return NextResponse.json({
    vinculo: { ...vinculo, parceiro_id: parceiroId },
    cofres_parceiro: cofresRes.data || [],
    lancamentos_parceiro: lancRes.data || [],
    historico_parceiro: historicoMeses,
    pendentes: [],
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { email_parceiro } = await request.json()
  if (!email_parceiro) return NextResponse.json({ erro: 'email obrigatório' }, { status: 400 })

  // Busca o parceiro pelo email (ignora maiúsculas, minúsculas e espaços)
  const { data: parceiro } = await supabase.from('users').select('id,nome,email').ilike('email', email_parceiro.trim()).single()
  if (!parceiro) return NextResponse.json({ erro: 'Usuário não encontrado com esse email' }, { status: 404 })
  if (parceiro.id === user.id) return NextResponse.json({ erro: 'Você não pode se vincular a si mesmo' }, { status: 400 })

  const { data, error } = await supabase.from('vinculos').insert({
    user_id: user.id, parceiro_id: parceiro.id, status: 'aceito', // aceita direto para simplificar
  }).select().single()

  if (error) {
    if (error.code === '23505') return NextResponse.json({ erro: 'Vínculo já existe com esse usuário' }, { status: 400 })
    return NextResponse.json({ erro: error.message }, { status: 400 })
  }

  // Cria o vínculo inverso também
  await supabase.from('vinculos').upsert({ user_id: parceiro.id, parceiro_id: user.id, status: 'aceito' }, { onConflict: 'user_id,parceiro_id' })

  return NextResponse.json({ vinculo: data, parceiro })
}

export async function DELETE() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  await supabase.from('vinculos').delete().or(`user_id.eq.${user.id},parceiro_id.eq.${user.id}`)
  return NextResponse.json({ ok: true })
}
