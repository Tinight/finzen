'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  // Em modo demo, redireciona direto para o dashboard
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('xxxx')) {
      router.push('/dashboard')
    }
  }, [])
  const [modo, setModo] = useState<'login' | 'cadastro' | 'recuperar'>('login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro(''); setSucesso('')
    try {
      if (modo === 'recuperar') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/reset`,
        })
        if (error) throw error
        setSucesso('Email enviado! Verifique sua caixa de entrada.')
        return
      }
      if (modo === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({
          email, password: senha,
          options: { data: { nome } },
        })
        if (error) throw error
        if (data.session) {
          router.push('/dashboard'); router.refresh()
        } else {
          setSucesso('Conta criada! Verifique seu email para confirmar.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
        router.push('/dashboard'); router.refresh()
      }
    } catch (err: any) {
      const msg = err.message || ''
      if (msg.includes('Invalid login')) setErro('Email ou senha incorretos.')
      else if (msg.includes('Email not confirmed')) setErro('Confirme seu email antes de entrar.')
      else if (msg.includes('Password should be')) setErro('A senha precisa ter pelo menos 6 caracteres.')
      else setErro(msg || 'Erro ao entrar')
    } finally { setLoading(false) }
  }

  async function loginDemo() {
    setLoading(true); setErro('')
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: process.env.NEXT_PUBLIC_DEMO_EMAIL || 'demo@finzen.app',
        password: process.env.NEXT_PUBLIC_DEMO_PASSWORD || 'demo123456',
      })
      if (error) throw error
      router.push('/dashboard'); router.refresh()
    } catch {
      setErro('Conta demo indisponível no momento.')
    } finally { setLoading(false) }
  }

  async function loginGoogle() {
    setLoadingGoogle(true); setErro('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { 
            access_type: 'offline',
            prompt: 'consent',
          },
          skipBrowserRedirect: false,
        },
      })
      if (error) throw error
    } catch (err: any) {
      setErro('Erro ao entrar com Google. Tente novamente.')
      setLoadingGoogle(false)
    }
  }

  async function loginAnonimo() {
    setLoading(true); setErro('')
    try {
      const { data, error } = await supabase.auth.signInAnonymously()
      if (error) throw error
      router.push('/dashboard'); router.refresh()
    } catch (err: any) {
      setErro(err.message || 'Erro ao entrar no modo demo. Verifique se o login anônimo está ativo no Supabase.')
    } finally { setLoading(false) }
  }

  const S: React.CSSProperties = {
    width: '100%', padding: '12px 16px', background: '#111827',
    border: '1px solid #1a2540', borderRadius: 12, color: '#e8f0ff',
    fontSize: 14, outline: 'none',
  }
  const L: React.CSSProperties = {
    fontSize: 12, color: '#5a7aa8', marginBottom: 6, display: 'block',
    textTransform: 'uppercase', letterSpacing: 0.8,
  }

  return (
    <div style={{ minHeight: '100vh', background: '#05080f', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 400, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '40px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: '#00d4ff', letterSpacing: -1 }}>Finzen</div>
          <div style={{ fontSize: 14, color: '#5a7aa8', marginTop: 6 }}>
            {modo === 'login' ? 'Entre na sua conta' : modo === 'cadastro' ? 'Crie sua conta' : 'Recuperar senha'}
          </div>
        </div>

        {/* Botão Google - só no login e cadastro */}
        {modo !== 'recuperar' && (
          <>
            <button
              onClick={loginAnonimo}
              disabled={loading}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #9b6dff 0%, #00d4ff 100%)', color: '#05080f', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 12 }}
            >
              {loading ? (
                <span>Entrando...</span>
              ) : (
                <>
                  <span>🚀</span>
                  Acessar Modo Demo (Sem Cadastro)
                </>
              )}
            </button>

            <button
              onClick={loginGoogle}
              disabled={loadingGoogle}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #1a2540', background: loadingGoogle ? '#111827' : '#ffffff08', color: '#e8f0ff', fontSize: 14, fontWeight: 500, cursor: loadingGoogle ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 20 }}
            >
              {loadingGoogle ? (
                <span style={{ color: '#5a7aa8' }}>Aguarde...</span>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continuar com Google
                </>
              )}
            </button>

            <button
              onClick={loginDemo}
              disabled={loading}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '2px solid #00d4ff40', background: '#00d4ff10', color: '#00d4ff', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}
            >
              ✦ Entrar como Visitante (Demo)
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <div style={{ flex: 1, height: 1, background: '#1a2540' }} />
              <span style={{ fontSize: 12, color: '#5a7aa8' }}>ou entre com sua conta</span>
              <div style={{ flex: 1, height: 1, background: '#1a2540' }} />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modo === 'cadastro' && (
            <div>
              <label style={L}>Nome</label>
              <input type="text" value={nome} onChange={e => setNome(e.target.value)} required placeholder="Seu nome" style={S} />
            </div>
          )}
          <div>
            <label style={L}>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="seu@email.com" style={S} />
          </div>
          {modo !== 'recuperar' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ ...L, marginBottom: 0 }}>Senha</label>
                {modo === 'login' && (
                  <button type="button" onClick={() => { setModo('recuperar'); setErro(''); setSucesso('') }} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 12, cursor: 'pointer' }}>
                    Esqueci a senha
                  </button>
                )}
              </div>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)} required placeholder="••••••••" style={S} />
            </div>
          )}

          {erro && (
            <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>
              {erro}
            </div>
          )}
          {sucesso && (
            <div style={{ background: '#00e5a020', border: '1px solid #00e5a040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#00e5a0' }}>
              {sucesso}
            </div>
          )}

          <button type="submit" disabled={loading} style={{ padding: 14, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Aguarde...' : modo === 'login' ? 'Entrar' : modo === 'cadastro' ? 'Criar conta' : 'Enviar email de recuperação'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {modo === 'recuperar' ? (
            <button onClick={() => { setModo('login'); setErro(''); setSucesso('') }} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 13, cursor: 'pointer' }}>
              ← Voltar para o login
            </button>
          ) : (
            <button onClick={() => { setModo(modo === 'login' ? 'cadastro' : 'login'); setErro(''); setSucesso('') }} style={{ background: 'none', border: 'none', color: '#00d4ff', fontSize: 13, cursor: 'pointer' }}>
              {modo === 'login' ? 'Não tem conta? Criar agora' : 'Já tem conta? Entrar'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
