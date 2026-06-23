import { createClient } from '@/lib/supabase/server'
import CofresClient from '@/components/cofres/CofresClient'
import { IS_DEMO, MOCK_COFRES } from '@/lib/mock-data'

export const revalidate = 0

export default async function CofresPage() {
  if (IS_DEMO) {
    return <CofresClient cofresIniciais={MOCK_COFRES} />
  }

  const supabase = await createClient()
  const { data } = await supabase
    .from('cofres')
    .select('*, cartao_detalhe:cartoes_detalhe(*)')
    .eq('ativo', true)
    .order('ordem')
  return <CofresClient cofresIniciais={data || []} />
}

