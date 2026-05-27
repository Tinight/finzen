import { createClient } from '@/lib/supabase/server'
import FinanciamentosClient from '@/components/financiamentos/FinanciamentosClient'
export const dynamic = 'force-dynamic'

export default async function FinanciamentosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [finRes, cofresRes] = await Promise.all([
    supabase.from('financiamentos').select('*, cofre:cofres(id,nome,tipo,cor,icone)').eq('user_id', user!.id).eq('ativo', true).order('created_at', { ascending: false }),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
  ])

  return <FinanciamentosClient financiamentosIniciais={finRes.data || []} cofres={cofresRes.data || []} />
}
