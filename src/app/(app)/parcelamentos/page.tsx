import { createClient } from '@/lib/supabase/server'
import ParcelamentosClient from '@/components/parcelamentos/ParcelamentosClient'
export const dynamic = 'force-dynamic'

export default async function ParcelamentosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [parcRes, cofresRes, catsRes] = await Promise.all([
    supabase.from('parcelamentos').select('*, cofre:cofres(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).eq('ativo', true).order('created_at', { ascending: false }),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return <ParcelamentosClient parcelamentosIniciais={parcRes.data || []} cofres={cofresRes.data || []} categorias={catsRes.data || []} />
}
