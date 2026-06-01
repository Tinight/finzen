'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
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
  { href: '/financiamentos', icon: '🏦', label: 'Financiamentos' },
  { href: '/casal', icon: '💑', label: 'Modo Casal' },
  { href: '/perfil', icon: '👤', label: 'Perfil' },
  { href: '/configuracoes', icon: '⚙️', label: 'Configurações' },
]

const NAV_MOBILE = [
  { href: '/dashboard', icon: '◈', label: 'Início' },
  { href: '/lancamentos', icon: '↕', label: 'Lançamentos' },
  { href: '/cofres', icon: '⬡', label: 'Cofres' },
  { href: '/relatorios', icon: '📊', label: 'Relatórios' },
  { href: '/perfil', icon: '👤', label: 'Perfil' },
]

// Cache de notificações em memória para evitar buscar a cada troca de página
let notifsCache: any[] = []
let notifsTimestamp = 0
const CACHE_TTL = 5 * 60 * 1000 // 5 minutos

interface Props { nomeUsuario: string; iniciaisUsuario: string }

export default function Sidebar({ nomeUsuario, iniciaisUsuario }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [notifs, setNotifs] = useState<any[]>(notifsCache)
  const [showNotifs, setShowNotifs] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const fetchingRef = useRef(false)

  useEffect(() => {
    const agora = Date.now()
    // Só busca se o cache expirou e não está buscando já
    if (agora - notifsTimestamp < CACHE_TTL || fetchingRef.current) return
    fetchingRef.current = true
    fetch('/api/v1/notificacoes')
      .then(r => r.json())
      .then(d => {
        notifsCache = d.notificacoes || []
        notifsTimestamp = Date.now()
        setNotifs(notifsCache)
      })
      .catch(() => {})
      .finally(() => { fetchingRef.current = false })
  }, [pathname])

  useEffect(() => { setMenuAberto(false) }, [pathname])

  async function sair() {
    notifsCache = []; notifsTimestamp = 0
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  const urgentes = notifs.filter(n => n.urgente).length

  const NavLink = ({ item, mobile = false }: { item: typeof NAV[0]; mobile?: boolean }) => {
    const ativo = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
    if (mobile) return (
      <Link href={item.href} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 16px', textDecoration: 'none', color: ativo ? '#00d4ff' : '#5a7aa8' }}>
        <span style={{ fontSize: 20 }}>{item.icon}</span>
        <span style={{ fontSize: 10, fontWeight: ativo ? 600 : 400 }}>{item.label}</span>
      </Link>
    )
    return (
      <Link href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderRadius: 10, textDecoration: 'none', background: ativo ? '#00d4ff18' : 'transparent', color: ativo ? '#00d4ff' : '#5a7aa8', fontSize: 13, fontWeight: ativo ? 600 : 400, borderLeft: `2px solid ${ativo ? '#00d4ff' : 'transparent'}` }}>
        <span style={{ fontSize: 15 }}>{item.icon}</span>{item.label}
      </Link>
    )
  }

  return (
    <>
      {/* ── SIDEBAR DESKTOP ── */}
      <aside style={{ width: 220, background: '#080d18', borderRight: '1px solid #1a2540', position: 'fixed', height: '100vh', display: 'flex', flexDirection: 'column', zIndex: 10, overflowY: 'auto' }} className="sidebar-desktop">
        <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid #1a2540', flexShrink: 0 }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
          <div style={{ fontSize: 10, color: '#5a7aa8', letterSpacing: 2, marginTop: 2, textTransform: 'uppercase' }}>Controle Financeiro</div>
        </div>
        <nav style={{ flex: 1, padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
          {NAV.map(item => <NavLink key={item.href} item={item} />)}
          {notifs.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <button onClick={() => setShowNotifs(!showNotifs)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', borderRadius: 10, border: `1px solid ${urgentes > 0 ? '#ff406040' : '#1a2540'}`, background: urgentes > 0 ? '#ff406010' : '#111827', color: urgentes > 0 ? '#ff6080' : '#8ba4c8', fontSize: 13, cursor: 'pointer', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span>{urgentes > 0 ? '🚨' : '🔔'}</span>Alertas</span>
                <span style={{ background: urgentes > 0 ? '#ff4060' : '#1a2540', color: urgentes > 0 ? '#fff' : '#8ba4c8', borderRadius: 20, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>{notifs.length}</span>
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
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#00d4ff22', border: '1px solid #00d4ff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#00d4ff', flexShrink: 0 }}>{iniciaisUsuario}</div>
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

      {/* ── HEADER MOBILE ── */}
      <header className="header-mobile" style={{ display: 'none', position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: '#080d18', borderBottom: '1px solid #1a2540', zIndex: 50, alignItems: 'center', justifyContent: 'space-between', padding: '0 16px' }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {urgentes > 0 && <span style={{ background: '#ff4060', color: '#fff', borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>🚨 {urgentes}</span>}
          <button onClick={() => setMenuAberto(!menuAberto)} style={{ background: 'none', border: 'none', color: '#e8f0ff', fontSize: 22, cursor: 'pointer', padding: 4 }}>
            {menuAberto ? '✕' : '☰'}
          </button>
        </div>
      </header>

      {/* ── MENU MOBILE DRAWER ── */}
      {menuAberto && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 49 }}>
          <div onClick={() => setMenuAberto(false)} style={{ position: 'absolute', inset: 0, background: '#00000070' }} />
          <div style={{ position: 'absolute', top: 56, left: 0, right: 0, background: '#080d18', borderBottom: '1px solid #1a2540', padding: '12px', display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '70vh', overflowY: 'auto' }}>
            {NAV.map(item => {
              const ativo = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
              return (
                <Link key={item.href} href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, textDecoration: 'none', background: ativo ? '#00d4ff18' : 'transparent', color: ativo ? '#00d4ff' : '#e8f0ff', fontSize: 15, fontWeight: ativo ? 600 : 400 }}>
                  <span style={{ fontSize: 18, width: 24, textAlign: 'center' }}>{item.icon}</span>{item.label}
                </Link>
              )
            })}
            <div style={{ height: 1, background: '#1a2540', margin: '8px 0' }} />
            <button onClick={sair} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, border: 'none', background: 'transparent', color: '#5a7aa8', fontSize: 15, cursor: 'pointer', textAlign: 'left' }}>
              <span style={{ width: 24, textAlign: 'center' }}>↩</span> Sair
            </button>
          </div>
        </div>
      )}

      {/* ── BOTTOM NAV MOBILE ── */}
      <nav className="bottom-nav-mobile" style={{ display: 'none', position: 'fixed', bottom: 0, left: 0, right: 0, height: 60, background: '#080d18', borderTop: '1px solid #1a2540', zIndex: 50, alignItems: 'center', justifyContent: 'space-around' }}>
        {NAV_MOBILE.map(item => <NavLink key={item.href} item={item} mobile />)}
      </nav>

      <style>{`
        @media (max-width: 768px) {
          .sidebar-desktop { display: none !important; }
          .header-mobile { display: flex !important; }
          .bottom-nav-mobile { display: flex !important; }
        }
      `}</style>
    </>
  )
}
