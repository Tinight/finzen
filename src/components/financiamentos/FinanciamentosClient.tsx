'use client'
import { useState } from 'react'
import type { Cofre } from '@/types'
import { formatMoeda } from '@/lib/utils'

interface Financiamento {
  id: string; descricao: string; valor_total: number; saldo_devedor: number
  valor_parcela: number; num_parcelas_total: number; num_parcelas_pagas: number
  dia_vencimento: number; taxa_juros?: number; ativo: boolean; cofre?: Partial<Cofre>; cofre_id: string
}

interface Props { financiamentosIniciais: Financiamento[]; cofres: Cofre[] }

const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }

export default function FinanciamentosClient({ financiamentosIniciais, cofres }: Props) {
  const [fins, setFins] = useState(financiamentosIniciais)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pagando, setPagando] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  const [descricao, setDescricao] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [valorParcela, setValorParcela] = useState('')
  const [numParcelas, setNumParcelas] = useState('')
  const [diaVenc, setDiaVenc] = useState('10')
  const [taxaJuros, setTaxaJuros] = useState('')
  const [cofreId, setCofreId] = useState('')

  async function criar(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setErro('')
    try {
      const res = await fetch('/api/v1/financiamentos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ descricao, valor_total: Number(valorTotal), valor_parcela: Number(valorParcela), num_parcelas_total: Number(numParcelas), dia_vencimento: Number(diaVenc), taxa_juros: taxaJuros ? Number(taxaJuros) : null, cofre_id: cofreId }) })
      const json = await res.json()
      if (json.erro) throw new Error(json.erro)
      setFins(prev => [json.financiamento, ...prev])
      setShowForm(false)
      setDescricao(''); setValorTotal(''); setValorParcela(''); setNumParcelas(''); setCofreId('')
    } catch (err: any) { setErro(err.message) }
    finally { setLoading(false) }
  }

  async function pagarParcela(id: string) {
    setPagando(id)
    try {
      const res = await fetch('/api/v1/financiamentos', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, registrar_pagamento: true }) })
      const json = await res.json()
      if (json.erro) throw new Error(json.erro)
      if (!json.financiamento.ativo) {
        setFins(prev => prev.filter(f => f.id !== id))
      } else {
        setFins(prev => prev.map(f => f.id === id ? json.financiamento : f))
      }
    } catch (err: any) { alert('Erro: ' + err.message) }
    finally { setPagando(null) }
  }

  async function excluir(id: string) {
    if (!confirm('Arquivar este financiamento?')) return
    await fetch(`/api/v1/financiamentos?id=${id}`, { method: 'DELETE' })
    setFins(prev => prev.filter(f => f.id !== id))
  }

  const totalDevendo = fins.reduce((a, f) => a + f.saldo_devedor, 0)
  const totalParcelas = fins.reduce((a, f) => a + f.valor_parcela, 0)

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Dívidas</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Financiamentos</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo financiamento</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }} className='grid-3col'>
        {[
          { label: 'Total financiado', valor: formatMoeda(fins.reduce((a, f) => a + f.valor_total, 0)), cor: '#5a7aa8' },
          { label: 'Saldo devedor total', valor: formatMoeda(totalDevendo), cor: '#ff4060' },
          { label: 'Parcelas mensais', valor: formatMoeda(totalParcelas), cor: '#ff9f43' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {fins.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8', fontSize: 13 }}>
          Nenhum financiamento cadastrado. Adicione financiamentos de carro, imóvel, etc.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {fins.map(f => {
            const progresso = f.num_parcelas_total > 0 ? (f.num_parcelas_pagas / f.num_parcelas_total) * 100 : 0
            const restante = f.num_parcelas_total - f.num_parcelas_pagas
            return (
              <div key={f.id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: '22px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: '#ff406020', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🏦</div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{f.descricao}</div>
                      <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>
                        {(f.cofre as any)?.icone} {(f.cofre as any)?.nome} · Vence dia {f.dia_vencimento}
                        {f.taxa_juros ? ` · ${f.taxa_juros}% a.m.` : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#ff4060' }}>{formatMoeda(f.saldo_devedor)}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8' }}>saldo devedor</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => pagarParcela(f.id)} disabled={pagando === f.id} style={{ padding: '8px 14px', borderRadius: 9, border: 'none', background: '#00e5a020', color: '#00e5a0', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        {pagando === f.id ? '...' : '✓ Pagar parcela'}
                      </button>
                      <button onClick={() => excluir(f.id)} style={{ width: 30, height: 30, borderRadius: 8, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer' }}>🗑</button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 14 }}>
                  {[
                    { label: 'Valor da parcela', val: formatMoeda(f.valor_parcela) },
                    { label: 'Parcelas pagas', val: `${f.num_parcelas_pagas}/${f.num_parcelas_total}` },
                    { label: 'Restantes', val: `${restante} parcelas` },
                    { label: 'Total financiado', val: formatMoeda(f.valor_total) },
                  ].map((k, i) => (
                    <div key={i} style={{ background: '#111827', borderRadius: 9, padding: '10px 12px' }}>
                      <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', marginBottom: 4 }}>{k.label}</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{k.val}</div>
                    </div>
                  ))}
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: '#5a7aa8' }}>Progresso do pagamento</span>
                    <span style={{ color: '#00e5a0', fontWeight: 600 }}>{progresso.toFixed(0)}% quitado</span>
                  </div>
                  <div style={{ height: 8, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progresso}%`, background: progresso === 100 ? '#00e5a0' : '#00d4ff', borderRadius: 4, transition: 'width 0.4s' }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 480, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Novo Financiamento</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={criar} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div><label style={L}>Descrição</label><input value={descricao} onChange={e => setDescricao(e.target.value)} required placeholder="Ex: Financiamento do carro" style={S} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Valor total (R$)</label><input value={valorTotal} onChange={e => setValorTotal(e.target.value)} type="number" step="0.01" required style={S} /></div>
                <div><label style={L}>Valor da parcela (R$)</label><input value={valorParcela} onChange={e => setValorParcela(e.target.value)} type="number" step="0.01" required style={S} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div><label style={L}>Nº parcelas</label><input value={numParcelas} onChange={e => setNumParcelas(e.target.value)} type="number" required style={S} /></div>
                <div><label style={L}>Dia vencimento</label><input value={diaVenc} onChange={e => setDiaVenc(e.target.value)} type="number" min="1" max="31" required style={S} /></div>
                <div><label style={L}>Taxa juros % a.m.</label><input value={taxaJuros} onChange={e => setTaxaJuros(e.target.value)} type="number" step="0.01" placeholder="Opcional" style={S} /></div>
              </div>
              <div>
                <label style={L}>Cofre (débito das parcelas)</label>
                <select value={cofreId} onChange={e => setCofreId(e.target.value)} required style={{ ...S, appearance: 'none' }}>
                  <option value="">— selecione —</option>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Criando...' : 'Cadastrar financiamento'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
