import { createClient } from '@/lib/supabase/server'
import ParcelamentosClient from '@/components/parcelamentos/ParcelamentosClient'
import { IS_DEMO, MOCK_PARCELAMENTOS, MOCK_COFRES, MOCK_CATEGORIAS } from '@/lib/mock-data'
export const revalidate = 60

export default async function ParcelamentosPage() {
  if (IS_DEMO) {
    return <ParcelamentosClient parcelamentosIniciais={MOCK_PARCELAMENTOS as any} cofres={MOCK_COFRES as any} categorias={MOCK_CATEGORIAS as any} />
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [parcRes, cofresRes, catsRes] = await Promise.all([
    supabase.from('parcelamentos').select('*, cofre:cofres(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).eq('ativo', true).order('created_at', { ascending: false }),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return <ParcelamentosClient parcelamentosIniciais={parcRes.data || []} cofres={cofresRes.data || []} categorias={catsRes.data || []} />
}

