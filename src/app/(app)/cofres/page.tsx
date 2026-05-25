import { createClient } from '@/lib/supabase/server'
import CofresClient from '@/components/cofres/CofresClient'

export const dynamic = 'force-dynamic'

export default async function CofresPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('cofres')
    .select('*, cartao_detalhe:cartoes_detalhe(*)')
    .eq('ativo', true)
    .order('ordem')
  return <CofresClient cofresIniciais={data || []} />
}
