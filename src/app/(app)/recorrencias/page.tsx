import { createClient } from '@/lib/supabase/server'
import RecorrenciasClient from '@/components/recorrencias/RecorrenciasClient'
export const dynamic = 'force-dynamic'

export default async function RecorrenciasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [recRes, cofresRes, catsRes] = await Promise.all([
    supabase.from('recorrencias').select('*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)').eq('user_id', user!.id).order('dia_vencimento'),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return <RecorrenciasClient recorrenciasIniciais={recRes.data || []} cofres={cofresRes.data || []} categorias={catsRes.data || []} />
}
