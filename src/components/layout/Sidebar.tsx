'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard', icon: '◈', label: 'Visão Geral' },
  { href: '/cofres', icon: '⬡', label: 'Cofres' },
  { href: '/lancamentos', icon: '↕', label: 'Lançamentos' },
  { href: '/relatorios', icon: '📊', label: 'Relatórios' },
  { href: '/investimentos', icon: '◎', label: 'Investimentos' },
  { href: '/metas', icon: '🎯', label: 'Metas' },
]

interface Props {
  nomeUsuario: string
  iniciaisUsuario: string
}

export default function Sidebar({ nomeUsuario, iniciaisUsuario }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function sair() {
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <aside style={{ width: 220, background: '#080d18', borderRight: '1px solid #1a2540', position: 'fixed', height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 10 }}>
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid #1a2540' }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
        <div style={{ fontSize: 10, color: '#5a7aa8', letterSpacing: 2, marginTop: 2, textTransform: 'uppercase' }}>Controle Financeiro</div>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV.map(item => {
          const ativo = pathname.startsWith(item.href)
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
              borderRadius: 10, textDecoration: 'none',
              background: ativo ? '#00d4ff18' : 'transparent',
              color: ativo ? '#00d4ff' : '#5a7aa8',
              fontSize: 13, fontWeight: ativo ? 600 : 400,
              borderLeft: `2px solid ${ativo ? '#00d4ff' : 'transparent'}`,
            }}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div style={{ padding: '14px 16px', borderTop: '1px solid #1a2540' }}>
        {/* Avatar + nome */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', marginBottom: 4 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#00d4ff22', border: '1px solid #00d4ff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#00d4ff', flexShrink: 0 }}>
            {iniciaisUsuario}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e8f0ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nomeUsuario}</div>
            <div style={{ fontSize: 10, color: '#5a7aa8' }}>conta pessoal</div>
          </div>
        </div>
        <button onClick={sair} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', borderRadius: 10, border: 'none', background: 'transparent', color: '#5a7aa8', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
          <span>↩</span> Sair
        </button>
      </div>
    </aside>
  )
}
