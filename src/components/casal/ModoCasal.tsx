'use client'
import { useState, useEffect } from 'react'
import { formatMoeda, nomeMes } from '@/lib/utils'

interface Parceiro { id: string; nome: string; email: string }
interface DadosCasal {
  vinculo: any | null
  cofres_parceiro: any[]
  lancamentos_parceiro: any[]
  pendentes: any[]
}

export default function ModoCasal() {
  const [dados, setDados] = useState<DadosCasal | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [vinculando, setVinculando] = useState(false)
  const [erro, setErro] = useState('')
  const [showForm, setShowForm] = useState(false)

  const mes = new Date().getMonth() + 1

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setLoading(true)
    try {
      const res = await fetch('/api/v1/casal')
      const json = await res.json()
      setDados(json)
    } catch { } finally { setLoading(false) }
  }

  async function vincular(e: React.FormEvent) {
    e.preventDefault(); setVinculando(true); setErro('')
    try {
      const res = await fetch('/api/v1/casal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email_parceiro: email }) })
      const json = await res.json()
      if (json.erro) throw new Error(json.erro)
      await carregar(); setShowForm(false); setEmail('')
    } catch (err: any) { setErro(err.message) } finally { setVinculando(false) }
  }

  async function desvincular() {
    if (!confirm('Desvincular parceiro? Os dados permanecem separados.')) return
    await fetch('/api/v1/casal', { method: 'DELETE' })
    await carregar()
  }

  if (loading) return <div style={{ color: '#5a7aa8', fontSize: 13, padding: 20 }}>Carregando...</div>

  const temVinculo = dados?.vinculo != null
  const patrimonioParceiro = (dados?.cofres_parceiro || []).reduce((a: number, c: any) => a + c.saldo_atual, 0)
  const receitasParceiro = (dados?.lancamentos_parceiro || []).filter((l: any) => l.natureza === 'entrada').reduce((a: number, l: any) => a + l.valor, 0)
  const gastosParceiro = (dados?.lancamentos_parceiro || []).filter((l: any) => l.natureza === 'saida').reduce((a: number, l: any) => a + l.valor, 0)

  return (
    <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24, marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Modo Casal 💑</div>
          <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>Visualize as finanças do casal juntas</div>
        </div>
        {!temVinculo && (
          <button onClick={() => setShowForm(!showForm)} style={{ padding: '8px 16px', borderRadius: 10, border: 'none', background: '#9b6dff', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            + Vincular parceiro
          </button>
        )}
        {temVinculo && (
          <button onClick={desvincular} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #ff406040', background: '#ff406010', color: '#ff6080', fontSize: 12, cursor: 'pointer' }}>
            Desvincular
          </button>
        )}
      </div>

      {showForm && !temVinculo && (
        <form onSubmit={vincular} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="Email do parceiro(a)" style={{ flex: 1, padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }} />
          <button type="submit" disabled={vinculando} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: vinculando ? '#1a2540' : '#9b6dff', color: vinculando ? '#5a7aa8' : '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {vinculando ? '...' : 'Vincular'}
          </button>
        </form>
      )}
      {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080', marginBottom: 14 }}>{erro}</div>}

      {!temVinculo ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: '#5a7aa8', fontSize: 13 }}>
          Nenhum parceiro vinculado. Vincule para ver as finanças juntas!
        </div>
      ) : (
        <div>
          {/* Info do parceiro */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#111827', borderRadius: 12, padding: '12px 16px', marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#9b6dff22', border: '1px solid #9b6dff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#9b6dff' }}>
              {(dados?.vinculo?.parceiro?.nome || dados?.vinculo?.solicitante?.nome || 'P')[0].toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{dados?.vinculo?.parceiro?.nome || dados?.vinculo?.solicitante?.nome || 'Parceiro'}</div>
              <div style={{ fontSize: 11, color: '#5a7aa8' }}>{dados?.vinculo?.parceiro?.email || dados?.vinculo?.solicitante?.email}</div>
            </div>
            <div style={{ marginLeft: 'auto', background: '#00e5a020', border: '1px solid #00e5a040', borderRadius: 20, padding: '3px 10px', fontSize: 11, color: '#00e5a0' }}>✓ Vinculado</div>
          </div>

          {/* KPIs do parceiro */}
          <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 10 }}>Finanças do parceiro — {nomeMes(mes)}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
            {[
              { label: 'Patrimônio', val: formatMoeda(patrimonioParceiro), cor: '#9b6dff' },
              { label: 'Receitas', val: formatMoeda(receitasParceiro), cor: '#00e5a0' },
              { label: 'Gastos', val: formatMoeda(gastosParceiro), cor: '#ff4060' },
            ].map((k, i) => (
              <div key={i} style={{ background: '#111827', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', marginBottom: 6 }}>{k.label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: k.cor }}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Cofres do parceiro */}
          {dados?.cofres_parceiro && dados.cofres_parceiro.length > 0 && (
            <div>
              <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 8 }}>Cofres do parceiro</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {dados.cofres_parceiro.map((c: any) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', background: '#111827', borderRadius: 9 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 16 }}>{c.icone}</span>
                      <span style={{ fontSize: 13 }}>{c.nome}</span>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: c.saldo_atual >= 0 ? (c.cor || '#9b6dff') : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
