import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const mes = parseInt(searchParams.get('mes') || String(new Date().getMonth() + 1))
  const ano = parseInt(searchParams.get('ano') || String(new Date().getFullYear()))

  // Mês anterior para comparativo
  const mesAnt = mes === 1 ? 12 : mes - 1
  const anoAnt = mes === 1 ? ano - 1 : ano

  const fmtPeriodo = (m: number, a: number) => {
    const inicio = `${a}-${String(m).padStart(2, '0')}-01`
    const fim = new Date(a, m, 0)
    return { inicio, fim: `${a}-${String(m).padStart(2, '0')}-${String(fim.getDate()).padStart(2, '0')}` }
  }

  const periodoAtual = fmtPeriodo(mes, ano)
  const periodoAnt = fmtPeriodo(mesAnt, anoAnt)

  const [mesAtualRes, mesAntRes, recRes] = await Promise.all([
    supabase.from('lancamentos').select('valor,natureza,categoria_id,categoria:categorias(id,nome,icone,cor)')
      .eq('user_id', user.id).gte('data_lancamento', periodoAtual.inicio).lte('data_lancamento', periodoAtual.fim),
    supabase.from('lancamentos').select('valor,natureza')
      .eq('user_id', user.id).gte('data_lancamento', periodoAnt.inicio).lte('data_lancamento', periodoAnt.fim),
    supabase.from('recorrencias').select('valor,natureza,dia_vencimento').eq('user_id', user.id).eq('ativo', true),
  ])

  const lancsAtual = mesAtualRes.data || []
  const lancsAnt = mesAntRes.data || []
  const recorrencias = recRes.data || []

  const calc = (lancs: any[]) => ({
    receitas: lancs.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0),
    gastos: lancs.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0),
  })

  const atual = calc(lancsAtual)
  const anterior = calc(lancsAnt)

  // Previsão do mês baseada em recorrências ainda não lançadas
  const hoje = new Date()
  const previsaoExtra = recorrencias
    .filter(r => {
      if (mes !== hoje.getMonth() + 1 || ano !== hoje.getFullYear()) return false
      return r.dia_vencimento > hoje.getDate()
    })
    .reduce((a: number, r: any) => r.natureza === 'saida' ? a + r.valor : a, 0)

  return NextResponse.json({
    atual,
    anterior,
    previsaoGastosRestantes: previsaoExtra,
    variacaoReceitas: anterior.receitas > 0 ? ((atual.receitas - anterior.receitas) / anterior.receitas) * 100 : 0,
    variacaoGastos: anterior.gastos > 0 ? ((atual.gastos - anterior.gastos) / anterior.gastos) * 100 : 0,
    lancamentosAtual: lancsAtual,
  })
}
