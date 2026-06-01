import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: perfil } = await supabase
    .from('users')
    .select('nome, avatar_url')
    .eq('id', user.id)
    .single()

  const nome = perfil?.nome || user.email?.split('@')[0] || 'Usuário'
  const iniciais = nome.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#05080f' }}>
      {/* Auto-refresh de sessão */}
      <Sidebar nomeUsuario={nome} iniciaisUsuario={iniciais} />
      <main style={{ marginLeft: 220, flex: 1, minHeight: '100vh', paddingBottom: 60 }} className="main-content">
        {children}
      </main>
      <style>{`
        @media (max-width: 768px) {
          .main-content { margin-left: 0 !important; padding-top: 56px; }
        }
      `}</style>
    </div>
  )
}
