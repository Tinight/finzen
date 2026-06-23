import { createClient } from '@/lib/supabase/server'
import LancamentosClient from '@/components/lancamentos/LancamentosClient'
import { IS_DEMO, MOCK_LANCAMENTOS, MOCK_COFRES, MOCK_CATEGORIAS } from '@/lib/mock-data'

export const revalidate = 0

export default async function LancamentosPage() {
  if (IS_DEMO) {
    return (
      <LancamentosClient
        lancamentosIniciais={MOCK_LANCAMENTOS}
        cofres={MOCK_COFRES}
        categorias={MOCK_CATEGORIAS}
      />
    )
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [lancRes, cofresRes, catsRes] = await Promise.all([
    supabase
      .from('lancamentos')
      .select(`*, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone), cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone), categoria:categorias(id,nome,icone,cor)`)
      .eq('user_id', user!.id)
      .order('data_lancamento', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('cofres').select('*').eq('user_id', user!.id).eq('ativo', true).order('ordem'),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`).eq('ativo', true),
  ])

  return (
    <LancamentosClient
      lancamentosIniciais={lancRes.data || []}
      cofres={cofresRes.data || []}
      categorias={catsRes.data || []}
    />
  )
}

