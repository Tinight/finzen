import { createClient } from '@/lib/supabase/server'
import MetasClient from '@/components/metas/MetasClient'

export const dynamic = 'force-dynamic'

export default async function MetasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const hoje = new Date()
  const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`

  const [metasRes, lancRes, catsRes] = await Promise.all([
    supabase
      .from('metas')
      .select('*, categoria:categorias(id,nome,icone,cor)')
      .eq('user_id', user!.id)
      .eq('ativo', true)
      .order('created_at', { ascending: false }),
    // Lançamentos do mês para calcular progresso
    supabase
      .from('lancamentos')
      .select('valor,natureza,categoria_id,data_lancamento')
      .eq('user_id', user!.id)
      .gte('data_lancamento', inicioMes),
    supabase
      .from('categorias')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${user!.id}`)
      .eq('ativo', true),
  ])

  return (
    <MetasClient
      metasIniciais={metasRes.data || []}
      lancamentosMes={lancRes.data || []}
      categorias={catsRes.data || []}
    />
  )
}
