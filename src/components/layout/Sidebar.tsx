'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard',      icon: '◈', label: 'Visão Geral' },
  { href: '/cofres',         icon: '⬡', label: 'Cofres'      },
  { href: '/lancamentos',    icon: '↕', label: 'Lançamentos' },
  { href: '/relatorios',     icon: '📊', label: 'Relatórios' },
  { href: '/investimentos',  icon: '◎', label: 'Investimentos'},
  { href: '/metas',          icon: '🎯', label: 'Metas'      },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router   = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <aside style={{
      width: 220, background: '#080d18', borderRight: '1px solid #1a2540',
      position: 'fixed', height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 10,
    }}>
      {/* Logo */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid #1a2540' }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>
          Finzen
        </div>
        <div style={{ fontSize: 10, color: '#5a7aa8', letterSpacing: 2, marginTop: 2, textTransform: 'uppercase' }}>
          Controle Financeiro
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV.map(item => {
          const ativo = pathname.startsWith(item.href)
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: 10, textDecoration: 'none',
              background:   ativo ? '#00d4ff18' : 'transparent',
              color:        ativo ? '#00d4ff'   : '#5a7aa8',
              fontSize: 13, fontWeight: ativo ? 600 : 400,
              borderLeft: `2px solid ${ativo ? '#00d4ff' : 'transparent'}`,
              transition: 'all 0.15s',
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '14px 16px', borderTop: '1px solid #1a2540' }}>
        <button onClick={handleLogout} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 14px', borderRadius: 10, border: 'none',
          background: 'transparent', color: '#5a7aa8', fontSize: 13,
          cursor: 'pointer', textAlign: 'left',
        }}>
          <span>↩</span> Sair
        </button>
      </div>
    </aside>
  )
}
