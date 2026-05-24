import { createClient } from '@/lib/supabase/server'
import LancamentosClient from '@/components/lancamentos/LancamentosClient'

export default async function LancamentosPage() {
  const supabase = await createClient()
  const { data: lancamentos } = await supabase
    .from('lancamentos')
    .select(`
      *,
      cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone),
      cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone),
      categoria:categorias(id,nome,icone,cor)
    `)
    .order('data_lancamento', { ascending: false })
    .limit(100)

  const { data: cofres } = await supabase
    .from('cofres')
    .select('*')
    .eq('ativo', true)
    .order('ordem')

  return <LancamentosClient lancamentosIniciais={lancamentos || []} cofres={cofres || []} />
}