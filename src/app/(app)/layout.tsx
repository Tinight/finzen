import { redirect } from 'next/navigation'
import { IS_DEMO, MOCK_USER } from '@/lib/mock-data'
import Sidebar from '@/components/layout/Sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let nome = 'Visitante'
  let iniciais = 'DE'

  if (!IS_DEMO) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/auth/login')

    const { data: perfil } = await supabase.from('users').select('nome').eq('id', user.id).single()
    nome = perfil?.nome || user.email?.split('@')[0] || 'Usuário'
    iniciais = nome.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()
  } else {
    nome = MOCK_USER.nome
    iniciais = 'DM'
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#05080f' }}>
      <Sidebar nomeUsuario={nome} iniciaisUsuario={iniciais} />
      <main style={{ marginLeft: 220, flex: 1, minHeight: '100vh', paddingBottom: 60 }} className="main-content">
        {IS_DEMO && (
          <div style={{ background: '#ff9f4318', borderBottom: '1px solid #ff9f4330', padding: '8px 24px', fontSize: 12, color: '#ff9f43', textAlign: 'center' }}>
            ✦ Modo Demonstração — dados fictícios para portfólio
          </div>
        )}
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
