import { createClient } from '@/lib/supabase/server'
import FaturaClient from '@/components/fatura/FaturaClient'
import { IS_DEMO, MOCK_COFRES } from '@/lib/mock-data'
export const revalidate = 0

export default async function FaturaPage() {
  if (IS_DEMO) {
    return <FaturaClient cofres={MOCK_COFRES} />
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: cofres } = await supabase.from('cofres').select('*, cartao_detalhe:cartoes_detalhe(*)').eq('user_id', user!.id).eq('ativo', true).order('ordem')

  return <FaturaClient cofres={cofres || []} />
}

