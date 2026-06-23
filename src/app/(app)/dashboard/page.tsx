import DashboardClient from '@/components/dashboard/DashboardClient'
import { IS_DEMO, MOCK_COFRES, MOCK_LANCAMENTOS, MOCK_CATEGORIAS, MOCK_HISTORICO_MESES } from '@/lib/mock-data'
import { nomeMes } from '@/lib/utils'

export const revalidate = 0

export default async function DashboardPage() {
  const now = new Date()
  const mes = now.getMonth() + 1
  const ano = now.getFullYear()

  // Modo demo: usa dados mockados
  if (IS_DEMO) {
    const lancMes = MOCK_LANCAMENTOS.map(l => ({
      id: l.id, descricao: l.descricao, valor: l.valor, natureza: l.natureza,
      categoria_id: l.categoria_id, data_lancamento: l.data_lancamento,
      cofre_origem_id: l.cofre_origem_id, cofre_destino_id: l.cofre_destino_id,
      tipo_movimento: l.tipo_movimento, categoria: l.categoria,
    }))
    return (
      <DashboardClient
        cofresIniciais={MOCK_COFRES}
        lancamentosMes={lancMes}
        lancamentosRecentes={MOCK_LANCAMENTOS}
        categorias={MOCK_CATEGORIAS}
        mesAtualNum={mes}
        anoAtual={ano}
        historicoMeses={MOCK_HISTORICO_MESES}
        parcelamentosAtivos={[
          { id: 'p-1', descricao: 'iPhone 15 Pro', valor_parcela: 400, num_parcelas: 12, parcelas_pagas: 3 },
          { id: 'p-2', descricao: 'MacBook Air', valor_parcela: 833.33, num_parcelas: 24, parcelas_pagas: 8 },
        ]}
        recorrenciasAtivas={[
          { id: 'r-1', descricao: 'Netflix', valor: 55.90, natureza: 'saida', dia_vencimento: 7, proxima_data: `${ano}-${String(mes).padStart(2,'0')}-07` },
          { id: 'r-2', descricao: 'Spotify', valor: 21.90, natureza: 'saida', dia_vencimento: 7, proxima_data: `${ano}-${String(mes).padStart(2,'0')}-07` },
          { id: 'r-3', descricao: 'Aluguel', valor: 1800, natureza: 'saida', dia_vencimento: 5, proxima_data: `${ano}-${String(mes).padStart(2,'0')}-05` },
          { id: 'r-4', descricao: 'Salário', valor: 6500, natureza: 'entrada', dia_vencimento: 5, proxima_data: `${ano}-${String(mes).padStart(2,'0')}-05` },
        ]}
      />
    )
  }

  // Modo normal com Supabase
  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const inicio = `${ano}-${String(mes).padStart(2, '0')}-01`
  const fimDate = new Date(ano, mes, 0)
  const fim = `${ano}-${String(mes).padStart(2, '0')}-${String(fimDate.getDate()).padStart(2, '0')}`
  const inicioHistorico = new Date(ano, mes - 7, 1)
  const inicioHist = `${inicioHistorico.getFullYear()}-${String(inicioHistorico.getMonth() + 1).padStart(2, '0')}-01`

  const [cofresRes, lancMesRes, lancRecentesRes, catsRes, parcRes, recRes] = await Promise.all([
    supabase.from('cofres').select('*, cartao_detalhe:cartoes_detalhe(*)').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('lancamentos').select('id,descricao,valor,natureza,categoria_id,data_lancamento,cofre_origem_id,cofre_destino_id,tipo_movimento,categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).gte('data_lancamento', inicioHist).lte('data_lancamento', fim).order('data_lancamento', { ascending: true }),
    supabase.from('lancamentos').select('*, categoria:categorias(id,nome,icone,cor), cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone)').eq('user_id', user!.id).order('data_lancamento', { ascending: false }).order('created_at', { ascending: false }).limit(8),
    supabase.from('categorias').select('id,nome,icone,cor,tipo,ativo,user_id').or(`user_id.is.null,user_id.eq.${user!.id}`),
    supabase.from('parcelamentos').select('id,descricao,valor_parcela,num_parcelas,parcelas_pagas').eq('user_id', user!.id).eq('ativo', true).order('created_at', { ascending: false }),
    supabase.from('recorrencias').select('id,descricao,valor,natureza,dia_vencimento,proxima_data').eq('user_id', user!.id).eq('ativo', true).order('dia_vencimento'),
  ])

  const todosLancs = lancMesRes.data || []
  const lancMes = todosLancs.filter(l => l.data_lancamento >= inicio)
  const lancMesNorm = lancMes.map((l: any) => ({ ...l, categoria: Array.isArray(l.categoria) ? l.categoria[0] ?? null : l.categoria }))

  const mapaHist: Record<string, { label: string; receitas: number; gastos: number; saldo: number }> = {}
  for (const l of todosLancs) {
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
      parcelamentosAtivos={parcRes.data || []}
      recorrenciasAtivas={recRes.data || []}
    />
  )
}
