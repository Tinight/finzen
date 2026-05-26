import { createClient } from '@/lib/supabase/server'
import RelatoriosClient from '@/components/relatorios/RelatoriosClient'

export const dynamic = 'force-dynamic'

export default async function RelatoriosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Busca últimos 6 meses de lançamentos
  const hoje = new Date()
  const seisAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
  const inicio = seisAtras.toISOString().split('T')[0]

  const [lancRes, cofresRes, catsRes] = await Promise.all([
    supabase
      .from('lancamentos')
      .select('id,valor,natureza,tipo_movimento,data_lancamento,categoria_id,categoria:categorias(id,nome,icone,cor),cofre_origem:cofres!cofre_origem_id(id,nome,tipo)')
      .eq('user_id', user!.id)
      .gte('data_lancamento', inicio)
      .order('data_lancamento', { ascending: true }),
    supabase.from('cofres').select('id,nome,tipo,saldo_atual,cor,icone').eq('user_id', user!.id).eq('ativo', true),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`),
  ])

  return (
    <RelatoriosClient
      lancamentos={lancRes.data || []}
      cofres={cofresRes.data || []}
      categorias={catsRes.data || []}
    />
  )
}
