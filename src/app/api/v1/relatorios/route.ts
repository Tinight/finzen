import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { IS_DEMO, MOCK_LANCAMENTOS, MOCK_COFRES, MOCK_RECORRENCIAS } from '@/lib/mock-data'

export async function GET() {
  if (IS_DEMO) {
    return NextResponse.json({
      lancamentos: MOCK_LANCAMENTOS,
      cofres: MOCK_COFRES,
      recorrencias: MOCK_RECORRENCIAS,
    })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const hoje = new Date()
  const inicio = `${hoje.getFullYear() - 1}-01-01`

  const [lancRes, cofresRes, recRes] = await Promise.all([
    supabase
      .from('lancamentos')
      .select(`id, descricao, valor, natureza, tipo_movimento, data_lancamento, categoria_id,
        cofre_origem_id, cofre_destino_id,
        categoria:categorias(id,nome,icone,cor),
        cofre_origem:cofres!cofre_origem_id(id,nome,tipo)`)
      .eq('user_id', user.id)
      .gte('data_lancamento', inicio)
      .order('data_lancamento', { ascending: true }),
    supabase.from('cofres').select('id,nome,tipo,saldo_atual,saldo_inicial,cor,icone').eq('user_id', user.id).eq('ativo', true),
    supabase.from('recorrencias').select('valor,natureza,dia_vencimento').eq('user_id', user.id).eq('ativo', true),
  ])

  const lancamentos = (lancRes.data || []).map((l: any) => ({
    ...l,
    categoria: Array.isArray(l.categoria) ? (l.categoria[0] ?? null) : l.categoria,
    cofre_origem: Array.isArray(l.cofre_origem) ? (l.cofre_origem[0] ?? null) : l.cofre_origem,
  }))

  return NextResponse.json({
    lancamentos,
    cofres: cofresRes.data || [],
    recorrencias: recRes.data || [],
  })
}
