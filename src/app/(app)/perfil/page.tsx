import { createClient } from '@/lib/supabase/server'
import PerfilClient from '@/components/perfil/PerfilClient'
export const dynamic = 'force-dynamic'

export default async function PerfilPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [perfilRes, catsRes] = await Promise.all([
    supabase.from('users').select('*').eq('id', user!.id).single(),
    supabase.from('categorias').select('*').or(`user_id.is.null,user_id.eq.${user!.id}`).order('tipo').order('nome'),
  ])

  return <PerfilClient perfil={perfilRes.data} categorias={catsRes.data || []} />
}
