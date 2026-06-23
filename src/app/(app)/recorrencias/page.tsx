import { createClient } from '@/lib/supabase/server'
import RecorrenciasClient from '@/components/recorrencias/RecorrenciasClient'
import { IS_DEMO, MOCK_RECORRENCIAS, MOCK_COFRES, MOCK_CATEGORIAS } from '@/lib/mock-data'
export const revalidate = 60

export default async function RecorrenciasPage() {
  if (IS_DEMO) {
    return <RecorrenciasClient recorrenciasIniciais={MOCK_RECORRENCIAS as any} cofres={MOCK_COFRES as any} categorias={MOCK_CATEGORIAS as any} />
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [recRes, cofresRes, catsRes] = await Promise.all([
    supabase.from('recorrencias').select('*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).order('dia_vencimento'),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return <RecorrenciasClient recorrenciasIniciais={recRes.data || []} cofres={cofresRes.data || []} categorias={catsRes.data || []} />
}

