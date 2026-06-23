import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const cofre_id = searchParams.get('cofre_id')
  const mes = searchParams.get('mes')
  const ano = searchParams.get('ano')

  // Busca cartões do usuário
  const { data: cofres } = await supabase
    .from('cofres')
    .select('*, cartao_detalhe:cartoes_detalhe(*)')
    .eq('user_id', user.id)
    .eq('tipo', 'cartao')
    .eq('ativo', true)

  if (!cofres || cofres.length === 0) return NextResponse.json({ faturas: [] })

  const faturas: any[] = []
  const agora = new Date()
  const mesNum = mes ? parseInt(mes) : agora.getMonth() + 1
  const anoNum = ano ? parseInt(ano) : agora.getFullYear()

  for (const cofre of cofres) {
    if (cofre_id && cofre.id !== cofre_id) continue

    const detalhe = Array.isArray(cofre.cartao_detalhe) ? cofre.cartao_detalhe[0] : cofre.cartao_detalhe
    if (!detalhe) continue

    // Período da fatura: do dia seguinte ao fechamento do mês anterior até o fechamento atual
    const fechamento = detalhe.dia_fechamento
    const inicioFatura = new Date(anoNum, mesNum - 2, fechamento + 1)
    const fimFatura = new Date(anoNum, mesNum - 1, fechamento)

    const inicio = inicioFatura.toISOString().split('T')[0]
    const fim = fimFatura.toISOString().split('T')[0]

    const { data: lancamentos } = await supabase
      .from('lancamentos')
      .select(`*, categoria:categorias(id,nome,icone,cor)`)
      .eq('user_id', user.id)
      .eq('cofre_origem_id', cofre.id)
      .eq('tipo_movimento', 'credito')
      .eq('natureza', 'saida')
      .gte('data_lancamento', inicio)
      .lte('data_lancamento', fim)
      .order('data_lancamento', { ascending: false })

    const total = (lancamentos || []).reduce((a: number, l: any) => a + l.valor, 0)

    faturas.push({
      cofre_id: cofre.id,
      cofre_nome: cofre.nome,
      cofre_cor: cofre.cor,
      cofre_icone: cofre.icone,
      limite_total: detalhe.limite_total,
      dia_vencimento: detalhe.dia_vencimento,
      dia_fechamento: detalhe.dia_fechamento,
      bandeira: detalhe.bandeira,
      total_fatura: total,
      limite_disponivel: detalhe.limite_total - total,
      periodo_inicio: inicio,
      periodo_fim: fim,
      mes: mesNum,
      ano: anoNum,
      lancamentos: lancamentos || [],
    })
  }

  return NextResponse.json({ faturas })
}
