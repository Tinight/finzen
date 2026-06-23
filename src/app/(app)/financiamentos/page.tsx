import { createClient } from '@/lib/supabase/server'
import FinanciamentosClient from '@/components/financiamentos/FinanciamentosClient'
import { IS_DEMO, MOCK_FINANCIAMENTOS, MOCK_COFRES } from '@/lib/mock-data'
export const revalidate = 60

export default async function FinanciamentosPage() {
  if (IS_DEMO) {
    return <FinanciamentosClient financiamentosIniciais={MOCK_FINANCIAMENTOS as any} cofres={MOCK_COFRES as any} />
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [finRes, cofresRes] = await Promise.all([
    supabase.from('financiamentos').select('*, cofre:cofres(id,nome,tipo,cor,icone)').eq('user_id', user!.id).eq('ativo', true).order('created_at', { ascending: false }),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
  ])

  return <FinanciamentosClient financiamentosIniciais={finRes.data || []} cofres={cofresRes.data || []} />
}

