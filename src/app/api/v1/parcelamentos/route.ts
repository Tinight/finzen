import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const SELECT = `*, cofre:cofres(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { data, error } = await supabase
    .from('parcelamentos')
    .select(SELECT)
    .eq('user_id', user.id)
    .eq('ativo', true)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ parcelamentos: data || [] })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const body = await request.json()
  const { descricao, valor_total, valor_parcela, num_parcelas, data_primeira, cofre_id, categoria_id } = body

  if (!descricao || !valor_total || !num_parcelas || !data_primeira || !cofre_id) {
    return NextResponse.json({ erro: 'Campos obrigatórios faltando' }, { status: 400 })
  }

  const parcela = valor_parcela || Number((valor_total / num_parcelas).toFixed(2))

  const { data: parcelamento, error } = await supabase
    .from('parcelamentos')
    .insert({
      user_id: user.id,
      descricao,
      valor_total: Number(valor_total),
      valor_parcela: parcela,
      num_parcelas: Number(num_parcelas),
      parcelas_pagas: 0,
      data_primeira,
      cofre_id,
      categoria_id: categoria_id || null,
      ativo: true,
    })
    .select(SELECT)
    .single()

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })

  // Gera os lançamentos das parcelas automaticamente
  const lancamentos: any[] = []
  for (let i = 0; i < Number(num_parcelas); i++) {
    const dataBase = new Date(data_primeira + 'T12:00:00')
    dataBase.setMonth(dataBase.getMonth() + i)
    const dataLanc = dataBase.toISOString().split('T')[0]

    lancamentos.push({
      user_id: user.id,
      descricao: `${descricao} (${i + 1}/${num_parcelas})`,
      valor: parcela,
      tipo_movimento: 'credito' as const,
      natureza: 'saida' as const,
      cofre_origem_id: cofre_id,
      categoria_id: categoria_id || null,
      data_lancamento: dataLanc,
      parcelamento_id: parcelamento.id,
      parcela_numero: i + 1,
      origem_registro: 'parcelamento',
    })
  }

  await supabase.from('lancamentos').insert(lancamentos)

  return NextResponse.json({ parcelamento })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ erro: 'id obrigatório' }, { status: 400 })

  // Remove lançamentos futuros do parcelamento (parcelas não pagas)
  const hoje = new Date().toISOString().split('T')[0]
  await supabase.from('lancamentos')
    .delete()
    .eq('parcelamento_id', id)
    .gte('data_lancamento', hoje)

  const { error } = await supabase.from('parcelamentos')
    .update({ ativo: false })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ erro: error.message }, { status: 400 })
  return NextResponse.json({ ok: true })
}
