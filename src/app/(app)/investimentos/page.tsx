import { createClient } from '@/lib/supabase/server'
import InvestimentosClient from '@/components/investimentos/InvestimentosClient'
import { IS_DEMO, MOCK_INVESTIMENTOS, MOCK_COFRES } from '@/lib/mock-data'

export const revalidate = 60

export default async function InvestimentosPage() {
  if (IS_DEMO) {
    const cofresFiltrados = MOCK_COFRES.filter(c => c.tipo !== 'cartao')
    return (
      <InvestimentosClient
        investimentosIniciais={MOCK_INVESTIMENTOS as any}
        cofres={cofresFiltrados as any}
      />
    )
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [invRes, cofresRes] = await Promise.all([
    supabase
      .from('investimentos')
      .select('*, cofre:cofres(id,nome,cor,icone), aportes(*)')
      .eq('user_id', user!.id)
      .eq('ativo', true)
      .order('saldo_atual', { ascending: false }),
    supabase
      .from('cofres')
      .select('id,nome,tipo,cor,icone,saldo_atual,user_id,saldo_inicial,ativo,ordem,created_at,updated_at')
      .eq('user_id', user!.id)
      .eq('ativo', true)
      .neq('tipo', 'cartao'),
  ])

  return (
    <InvestimentosClient
      investimentosIniciais={invRes.data || []}
      cofres={cofresRes.data || []}
    />
  )
}

