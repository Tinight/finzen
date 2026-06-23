import { createClient } from '@/lib/supabase/server'
import MetasClient from '@/components/metas/MetasClient'
import { IS_DEMO, MOCK_METAS, MOCK_LANCAMENTOS, MOCK_CATEGORIAS } from '@/lib/mock-data'

export const revalidate = 60

export default async function MetasPage() {
  if (IS_DEMO) {
    const hoje = new Date()
    const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
    const lancamentosFiltrados = MOCK_LANCAMENTOS.filter(l => l.data_lancamento >= inicioMes)
    
    return (
      <MetasClient
        metasIniciais={MOCK_METAS as any}
        lancamentosMes={lancamentosFiltrados as any}
        categorias={MOCK_CATEGORIAS as any}
      />
    )
  }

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

