'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard', icon: '◈', label: 'Visão Geral' },
  { href: '/cofres', icon: '⬡', label: 'Cofres' },
  { href: '/lancamentos', icon: '↕', label: 'Lançamentos' },
  { href: '/fatura', icon: '💳', label: 'Fatura' },
  { href: '/parcelamentos', icon: '📋', label: 'Parcelamentos' },
  { href: '/recorrencias', icon: '🔁', label: 'Recorrências' },
  { href: '/relatorios', icon: '📊', label: 'Relatórios' },
  { href: '/investimentos', icon: '◎', label: 'Investimentos' },
  { href: '/metas', icon: '🎯', label: 'Metas' },
]

interface Notificacao {
  tipo: string
  titulo: string
  mensagem: string
  urgente: boolean
}

interface Props {
  nomeUsuario: string
  iniciaisUsuario: string
}

export default function Sidebar({ nomeUsuario, iniciaisUsuario }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [notifs, setNotifs] = useState<Notificacao[]>([])
  const [showNotifs, setShowNotifs] = useState(false)

  useEffect(() => {
    fetch('/api/v1/notificacoes')
      .then(r => r.json())
      .then(d => setNotifs(d.notificacoes || []))
      .catch(() => {})
  }, [pathname])

  async function sair() {
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  const urgentes = notifs.filter(n => n.urgente).length
  const total = notifs.length

  return (
    <aside style={{ width: 220, background: '#080d18', borderRight: '1px solid #1a2540', position: 'fixed', height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 10, overflowY: 'auto' }}>
      <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid #1a2540', flexShrink: 0 }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
        <div style={{ fontSize: 10, color: '#5a7aa8', letterSpacing: 2, marginTop: 2, textTransform: 'uppercase' }}>Controle Financeiro</div>
      </div>

      <nav style={{ flex: 1, padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV.map(item => {
          const ativo = pathname.startsWith(item.href)
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px',
              borderRadius: 10, textDecoration: 'none',
              background: ativo ? '#00d4ff18' : 'transparent',
              color: ativo ? '#00d4ff' : '#5a7aa8',
              fontSize: 13, fontWeight: ativo ? 600 : 400,
              borderLeft: `2px solid ${ativo ? '#00d4ff' : 'transparent'}`,
            }}>
              <span style={{ fontSize: 15 }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}

        {total > 0 && (
          <div style={{ marginTop: 6 }}>
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderRadius: 10, border: `1px solid ${urgentes > 0 ? '#ff406040' : '#1a2540'}`, background: urgentes > 0 ? '#ff406010' : '#111827', color: urgentes > 0 ? '#ff6080' : '#8ba4c8', fontSize: 13, cursor: 'pointer', justifyContent: 'space-between' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{urgentes > 0 ? '🚨' : '🔔'}</span>
                Alertas
              </span>
              <span style={{ background: urgentes > 0 ? '#ff4060' : '#1a2540', color: urgentes > 0 ? '#fff' : '#8ba4c8', borderRadius: 20, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>{total}</span>
            </button>

            {showNotifs && (
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 5 }}>
                {notifs.map((n, i) => (
                  <div key={i} style={{ padding: '9px 12px', borderRadius: 10, background: n.urgente ? '#ff406010' : '#111827', border: `1px solid ${n.urgente ? '#ff406030' : '#1a2540'}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: n.urgente ? '#ff6080' : '#e8f0ff', marginBottom: 3 }}>{n.titulo}</div>
                    <div style={{ fontSize: 11, color: '#5a7aa8', lineHeight: 1.4 }}>{n.mensagem}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: '1px solid #1a2540', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', marginBottom: 2 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#00d4ff22', border: '1px solid #00d4ff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#00d4ff', flexShrink: 0 }}>
            {iniciaisUsuario}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e8f0ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nomeUsuario}</div>
            <div style={{ fontSize: 10, color: '#5a7aa8' }}>conta pessoal</div>
          </div>
        </div>
        <button onClick={sair} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '7px 14px', borderRadius: 10, border: 'none', background: 'transparent', color: '#5a7aa8', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
          <span>↩</span> Sair
        </button>
      </div>
    </aside>
  )
}
