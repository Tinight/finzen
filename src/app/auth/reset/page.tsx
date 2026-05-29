'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function ResetPage() {
  const router = useRouter()
  const supabase = createClient()
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (senha !== confirmar) { setErro('As senhas não coincidem.'); return }
    if (senha.length < 6) { setErro('A senha precisa ter pelo menos 6 caracteres.'); return }
    setLoading(true); setErro('')
    try {
      const { error } = await supabase.auth.updateUser({ password: senha })
      if (error) throw error
      setSucesso(true)
      setTimeout(() => { router.push('/dashboard'); router.refresh() }, 2000)
    } catch (err: any) {
      setErro(err.message || 'Erro ao redefinir senha')
    } finally { setLoading(false) }
  }

  const S: React.CSSProperties = { width: '100%', padding: '12px 16px', background: '#111827', border: '1px solid #1a2540', borderRadius: 12, color: '#e8f0ff', fontSize: 14, outline: 'none' }
  const L: React.CSSProperties = { fontSize: 12, color: '#5a7aa8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.8 }

  return (
    <div style={{ minHeight: '100vh', background: '#05080f', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 400, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '40px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
          <div style={{ fontSize: 14, color: '#5a7aa8', marginTop: 6 }}>Redefinir senha</div>
        </div>
        {sucesso ? (
          <div style={{ textAlign: 'center', color: '#00e5a0', fontSize: 14 }}>✓ Senha redefinida! Redirecionando...</div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div><label style={L}>Nova senha</label><input type="password" value={senha} onChange={e => setSenha(e.target.value)} required placeholder="••••••••" style={S} /></div>
            <div><label style={L}>Confirmar senha</label><input type="password" value={confirmar} onChange={e => setConfirmar(e.target.value)} required placeholder="••••••••" style={S} /></div>
            {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
            <button type="submit" disabled={loading} style={{ padding: 14, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Salvando...' : 'Redefinir senha'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
