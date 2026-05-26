import { createClient } from '@/lib/supabase/server'
import DashboardClient from '@/components/dashboard/DashboardClient'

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

  const [cofresRes, lancMesRes, lancRecentesRes, catsRes] = await Promise.all([
    supabase
      .from('cofres')
      .select('*, cartao_detalhe:cartoes_detalhe(*)')
      .eq('user_id', user!.id)
      .eq('ativo', true)
      .order('ordem'),
    supabase
      .from('lancamentos')
      .select('id,valor,natureza,categoria_id,categoria:categorias(id,nome,icone,cor)')
      .eq('user_id', user!.id)
      .gte('data_lancamento', inicio)
      .lte('data_lancamento', fim),
    supabase
      .from('lancamentos')
      .select(`*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`)
      .eq('user_id', user!.id)
      .order('data_lancamento', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('categorias')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  // Normaliza categoria (Supabase retorna array em joins com foreign key)
  const lancMesNorm = (lancMesRes.data || []).map((l: any) => ({
    ...l,
    categoria: Array.isArray(l.categoria) ? l.categoria[0] ?? null : l.categoria,
  }))

  return (
    <DashboardClient
      cofresIniciais={cofresRes.data || []}
      lancamentosMes={lancMesNorm}
      lancamentosRecentes={lancRecentesRes.data || []}
      categorias={catsRes.data || []}
      mesAtualNum={mes}
      anoAtual={ano}
    />
  )
}
