import { createClient } from '@/lib/supabase/server'
import LancamentosClient from '@/components/lancamentos/LancamentosClient'

export const dynamic = 'force-dynamic'

export default async function LancamentosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [lancRes, cofresRes, catsRes] = await Promise.all([
    supabase.from('lancamentos').select(`*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`).order('data_lancamento', { ascending: false }).limit(100),
    supabase.from('cofres').select('*').eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return <LancamentosClient lancamentosIniciais={lancRes.data || []} cofres={cofresRes.data || []} categorias={catsRes.data || []} />
}
