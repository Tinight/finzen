import { createClient } from '@/lib/supabase/server'
import DashboardClient from '@/components/dashboard/DashboardClient'
import { nomeMes } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const now = new Date()
  const mes = now.getMonth() + 1
  const ano = now.getFullYear()
  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`
  const fimDate = new Date(ano, mes, 0)
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${String(fimDate.getDate()).padStart(2, '0')}`

  // Histórico de 6 meses para o gráfico
  const inicioHistorico = new Date(ano, mes - 7, 1)
  const inicioHist = `${inicioHistorico.getFullYear()}-${String(inicioHistorico.getMonth() + 1).padStart(2, '0')}-01`

  const [cofresRes, lancMesRes, lancRecentesRes, catsRes, lancHistRes] = await Promise.all([
    supabase.from('cofres').select('*, cartao_detalhe:cartoes_detalhe(*)').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('lancamentos').select('id,valor,natureza,categoria_id,categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).gte('data_lancamento', inicio).lte('data_lancamento', fim),
    supabase.from('lancamentos').select(`*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`).eq('user_id', user!.id).order('data_lancamento', { ascending: false }).order('created_at', { ascending: false }).limit(10),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
    supabase.from('lancamentos').select('valor,natureza,data_lancamento').eq('user_id', user!.id).gte('data_lancamento', inicioHist).lte('data_lancamento', fim),
  ])

  const lancMesNorm = (lancMesRes.data || []).map((l: any) => ({
    ...l,
    categoria: Array.isArray(l.categoria) ? l.categoria[0] ?? null : l.categoria,
  }))

  // Calcular histórico de meses
  const mapaHist: Record<string, { label: string; receitas: number; gastos: number; saldo: number }> = {}
  for (const l of lancHistRes.data || []) {
    const [a, m] = l.data_lancamento.split('-')
    const key = `${a}-${m}`
    if (!mapaHist[key]) mapaHist[key] = { label: `${nomeMes(parseInt(m)).slice(0, 3)}/${a.slice(2)}`, receitas: 0, gastos: 0, saldo: 0 }
    if (l.natureza === 'entrada') mapaHist[key].receitas += l.valor
    if (l.natureza === 'saida') mapaHist[key].gastos += l.valor
  }
  const historicoMeses = Object.entries(mapaHist).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => ({ ...v, saldo: v.receitas - v.gastos }))

  return (
    <DashboardClient
      cofresIniciais={cofresRes.data || []}
      lancamentosMes={lancMesNorm}
      lancamentosRecentes={lancRecentesRes.data || []}
      categorias={catsRes.data || []}
      mesAtualNum={mes}
      anoAtual={ano}
      historicoMeses={historicoMeses}
    />
  )
}
