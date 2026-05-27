import { createClient } from '@/lib/supabase/server'
import FaturaClient from '@/components/fatura/FaturaClient'
export const dynamic = 'force-dynamic'

export default async function FaturaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: cofres } = await supabase.from('cofres').select('*, cartao_detalhe:cartoes_detalhe(*)').eq('user_id', user!.id).eq('ativo', true).order('ordem')

  return <FaturaClient cofres={cofres || []} />
}
