import { createClient } from '@/lib/supabase/server'
import PerfilClient from '@/components/perfil/PerfilClient'
import { IS_DEMO, MOCK_USER, MOCK_CATEGORIAS } from '@/lib/mock-data'
export const revalidate = 60

export default async function PerfilPage() {
  if (IS_DEMO) {
    return <PerfilClient perfil={MOCK_USER as any} categorias={MOCK_CATEGORIAS as any} />
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [perfilRes, catsRes] = await Promise.all([
    supabase.from('users').select('*').eq('id', user!.id).single(),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`).order('tipo').order('nome'),
  ])

  return <PerfilClient perfil={perfilRes.data} categorias={catsRes.data || []} />
}

