'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail]       = useState('')
  const [senha, setSenha]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [erro, setErro]         = useState('')
  const [modo, setModo]         = useState<'login' | 'cadastro'>('login')
  const [nome, setNome]         = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErro('')

    try {
      if (modo === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({ email, password: senha })
        if (error) throw error
        if (data.user) {
          await supabase.from('users').insert({
            id: data.user.id, email, nome
          })
        }
        router.push('/dashboard')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
        router.push('/dashboard')
      }
    } catch (err: any) {
      setErro(err.message || 'Erro ao entrar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#05080f', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '20px'
    }}>
      <div style={{
        width: '100%', maxWidth: 400,
        background: '#0d1220', border: '1px solid #1a2540',
        borderRadius: 20, padding: '40px 32px',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>
            Finzen
          </div>
          <div style={{ fontSize: 14, color: '#5a7aa8', marginTop: 6 }}>
            {modo === 'login' ? 'Entre na sua conta' : 'Crie sua conta'}
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modo === 'cadastro' && (
            <div>
              <label style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Nome
              </label>
              <input
                type="text" value={nome} onChange={e => setNome(e.target.value)} required
                placeholder="Seu nome"
                style={{
                  width: '100%', padding: '12px 16px',
                  background: '#111827', border: '1px solid #1a2540',
                  borderRadius: 12, color: '#e8f0ff', fontSize: 14,
                  outline: 'none',
                }}
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Email
            </label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)} required
              placeholder="seu@email.com"
              style={{
                width: '100%', padding: '12px 16px',
                background: '#111827', border: '1px solid #1a2540',
                borderRadius: 12, color: '#e8f0ff', fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Senha
            </label>
            <input
              type="password" value={senha} onChange={e => setSenha(e.target.value)} required
              placeholder="••••••••"
              style={{
                width: '100%', padding: '12px 16px',
                background: '#111827', border: '1px solid #1a2540',
                borderRadius: 12, color: '#e8f0ff', fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          {erro && (
            <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff4060' }}>
              {erro}
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            padding: '14px', borderRadius: 12, border: 'none',
            background: loading ? '#1a2540' : '#00d4ff',
            color: loading ? '#5a7aa8' : '#05080f',
            fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
          }}>
            {loading ? 'Aguarde...' : modo === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button onClick={() => setModo(modo === 'login' ? 'cadastro' : 'login')} style={{
            background: 'none', border: 'none', color: '#00d4ff',
            fontSize: 13, cursor: 'pointer',
          }}>
            {modo === 'login' ? 'Não tem conta? Criar agora' : 'Já tem conta? Entrar'}
          </button>
        </div>
      </div>
    </div>
  )
}
