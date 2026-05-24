import { createClient } from '@/lib/supabase/server'
import CofresClient from '@/components/cofres/CofresClient'

export default async function CofresPage() {
  const supabase = await createClient()
  const { data: cofres } = await supabase
    .from('cofres')
    .select('*, cartao_detalhe:cartoes_detalhe(*)')
    .eq('ativo', true)
    .order('ordem')
  return <CofresClient cofresIniciais={cofres || []} />
}
