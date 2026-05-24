import { createClient } from '@/lib/supabase/server'
import DashboardClient from '@/components/dashboard/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Busca dados do servidor
  const [{ data: cofres }, { data: lancamentos }, { data: categorias }] = await Promise.all([
    supabase.from('cofres').select('*, cartao_detalhe:cartoes_detalhe(*)').eq('ativo', true).order('ordem'),
    supabase.from('lancamentos').select(`
      *, cofre_origem:cofres!cofre_origem_id(id,nome,tipo,cor,icone),
      cofre_destino:cofres!cofre_destino_id(id,nome,tipo,cor,icone),
      categoria:categorias(id,nome,icone,cor)
    `).order('data_lancamento', { ascending: false }).limit(10),
    supabase.from('categorias').select('*').or('user_id.is.null,user_id.eq.' + user!.id),
  ])

  return (
    <DashboardClient
      cofresIniciais={cofres || []}
      lancamentosIniciais={lancamentos || []}
      categoriasIniciais={categorias || []}
      userName={user?.email || ''}
    />
  )
}
