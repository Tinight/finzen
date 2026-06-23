import { createClient } from '@/lib/supabase/server'
import RelatoriosClient from '@/components/relatorios/RelatoriosClient'
import { IS_DEMO, MOCK_LANCAMENTOS, MOCK_COFRES, MOCK_CATEGORIAS } from '@/lib/mock-data'

export const revalidate = 60

export default async function RelatoriosPage() {
  if (IS_DEMO) {
    const hoje = new Date()
    const seisAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
    const inicio = seisAtras.toISOString().split('T')[0]
    
    const lancamentosFiltrados = MOCK_LANCAMENTOS.filter(l => l.data_lancamento >= inicio)
    
    return (
      <RelatoriosClient
        lancamentos={lancamentosFiltrados as any}
        cofres={MOCK_COFRES as any}
        categorias={MOCK_CATEGORIAS as any}
      />
    )
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const hoje = new Date()
  const seisAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
  const inicio = seisAtras.toISOString().split('T')[0]

  const [lancRes, cofresRes, catsRes] = await Promise.all([
    supabase
      .from('lancamentos')
      .select('id,valor,natureza,tipo_movimento,data_lancamento,categoria_id,categoria:categorias(id,nome,icone,cor),cofre_origem:cofres!cofre_origem_id(id,nome,tipo)')
      .eq('user_id', user!.id)
      .gte('data_lancamento', inicio)
      .order('data_lancamento', { ascending: true }),
    supabase
      .from('cofres')
      .select('id,nome,tipo,saldo_atual,cor,icone,user_id,saldo_inicial,ativo,ordem,created_at,updated_at')
      .eq('user_id', user!.id)
      .eq('ativo', true),
    supabase
      .from('categorias')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  const lancNorm = (lancRes.data || []).map((l: any) => ({
    ...l,
    categoria: Array.isArray(l.categoria) ? l.categoria[0] ?? null : l.categoria,
    cofre_origem: Array.isArray(l.cofre_origem) ? l.cofre_origem[0] ?? null : l.cofre_origem,
  }))

  return (
    <RelatoriosClient
      lancamentos={lancNorm}
      cofres={cofresRes.data || []}
      categorias={catsRes.data || []}
    />
  )
}

