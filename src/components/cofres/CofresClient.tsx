'use client'
import React, { useState } from 'react'
import type { Cofre } from '@/types'
import { formatMoeda, ICONES_COFRE, LABELS_COFRE } from '@/lib/utils'
import { criarCofre } from '@/lib/api/cofres'

export default function CofresClient({ cofresIniciais }: { cofresIniciais: Cofre[] }) {
  const [cofres,     setCofres]     = useState(cofresIniciais)
  const [showForm,   setShowForm]   = useState(false)
  const [tipo,       setTipo]       = useState<Cofre['tipo']>('banco')
  const [nome,       setNome]       = useState('')
  const [saldo,      setSaldo]      = useState('')
  const [limite,     setLimite]     = useState('')
  const [venc,       setVenc]       = useState('')
  const [fecha,      setFecha]      = useState('')
  const [loading,    setLoading]    = useState(false)

  const patrimonio  = cofres.reduce((a, c) => a + c.saldo_atual, 0)
  const totalAtivos = cofres.filter(c => c.saldo_atual > 0).reduce((a, c) => a + c.saldo_atual, 0)
  const totalDividas= Math.abs(cofres.filter(c => c.saldo_atual < 0).reduce((a, c) => a + c.saldo_atual, 0))

  const grupos = [
    { tipo: 'banco',     label: 'Contas Bancárias',  cor: '#00d4ff' },
    { tipo: 'cartao',    label: 'Cartões de Crédito', cor: '#9b6dff' },
    { tipo: 'corretora', label: 'Investimentos',       cor: '#00e5a0' },
    { tipo: 'dinheiro',  label: 'Dinheiro Físico',    cor: '#ffd166' },
  ] as const

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const novo = await criarCofre({
        nome, tipo,
        saldo_inicial: parseFloat(saldo) || 0,
        icone: ICONES_COFRE[tipo],
        limite_total:   tipo === 'cartao' ? parseFloat(limite) : undefined,
        dia_vencimento: tipo === 'cartao' ? parseInt(venc)     : undefined,
        dia_fechamento: tipo === 'cartao' ? parseInt(fecha)    : undefined,
      })
      setCofres(prev => [...prev, novo])
      setShowForm(false)
      setNome(''); setSaldo(''); setLimite(''); setVenc(''); setFecha('')
    } catch (err: any) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  const S: React.CSSProperties = {
    width: '100%', padding: '11px 14px', background: '#111827',
    border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff',
    fontSize: 13, outline: 'none',
  }

  return (
    <div style={{ padding: '32px', maxWidth: 900 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Cofres</div>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>Onde está cada real</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{
          padding: '10px 20px', borderRadius: 12, border: 'none',
          background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer',
        }}>+ Novo cofre</button>
      </div>

      {/* Resumo */}
      <div style={{ background: 'linear-gradient(135deg, #091428, #0d1f3c)', border: '1px solid #00d4ff22', borderRadius: 18, padding: '24px 28px', marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Patrimônio Líquido</div>
          <div style={{ fontSize: 38, fontWeight: 800, color: '#00d4ff', letterSpacing: -1.5 }}>{formatMoeda(patrimonio)}</div>
        </div>
        <div style={{ display: 'flex', gap: 32 }}>
          <div><div style={{ fontSize: 11, color: '#5a7aa8', marginBottom: 4 }}>↑ Ativos</div><div style={{ fontSize: 20, fontWeight: 700, color: '#00e5a0' }}>{formatMoeda(totalAtivos)}</div></div>
          <div><div style={{ fontSize: 11, color: '#5a7aa8', marginBottom: 4 }}>↓ Dívidas</div><div style={{ fontSize: 20, fontWeight: 700, color: '#ff4060' }}>{formatMoeda(totalDividas)}</div></div>
        </div>
      </div>

      {/* Grupos */}
      {grupos.map(g => {
        const lista = cofres.filter(c => c.tipo === g.tipo)
        if (lista.length === 0) return null
        return (
          <div key={g.tipo} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 12 }}>{g.label}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {lista.map(c => (
                <div key={c.id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: '18px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 12, background: (c.cor||g.cor)+'20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{c.icone}</div>
                    <span style={{ fontSize: 10, color: g.cor, background: g.cor+'22', padding: '3px 8px', borderRadius: 20 }}>{g.label.split(' ')[0]}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#8ba4c8', marginBottom: 4 }}>{c.nome}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: c.saldo_atual >= 0 ? g.cor : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</div>
                  {c.tipo === 'cartao' && c.cartao_detalhe && (
                    <div style={{ marginTop: 12 }}>
                      <div style={{ height: 4, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(Math.abs(c.saldo_atual) / (c.cartao_detalhe as any).limite_total * 100, 100)}%`, background: g.cor, borderRadius: 4 }}/>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#5a7aa8', marginTop: 4 }}>
                        <span>Fatura: {formatMoeda(Math.abs(c.saldo_atual))}</span>
                        <span>Limite: {formatMoeda((c.cartao_detalhe as any).limite_total)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {cofres.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px', color: '#5a7aa8' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏦</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Nenhum cofre cadastrado</div>
          <div style={{ fontSize: 13 }}>Adicione seus bancos, cartões e investimentos para começar</div>
        </div>
      )}

      {/* Modal novo cofre */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000080', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 440, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Novo Cofre</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Tipo</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {(['banco','cartao','corretora','dinheiro'] as const).map(t => (
                    <button key={t} type="button" onClick={() => setTipo(t)} style={{
                      padding: '10px', borderRadius: 10, border: `1px solid ${tipo===t ? '#00d4ff60' : '#1a2540'}`,
                      background: tipo===t ? '#00d4ff18' : '#111827', color: tipo===t ? '#00d4ff' : '#8ba4c8', fontSize: 12, cursor: 'pointer',
                    }}>{ICONES_COFRE[t]} {LABELS_COFRE[t]}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Nome</label>
                <input value={nome} onChange={e => setNome(e.target.value)} required placeholder={tipo === 'banco' ? 'Bradesco C/C' : tipo === 'cartao' ? 'Nubank' : tipo === 'corretora' ? 'XP Investimentos' : 'Carteira'} style={S}/>
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Saldo atual</label>
                <input value={saldo} onChange={e => setSaldo(e.target.value)} type="number" step="0.01" placeholder="0,00" style={S}/>
              </div>
              {tipo === 'cartao' && (<>
                <div>
                  <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Limite total</label>
                  <input value={limite} onChange={e => setLimite(e.target.value)} type="number" step="0.01" required placeholder="5000,00" style={S}/>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Dia vencimento</label>
                    <input value={venc} onChange={e => setVenc(e.target.value)} type="number" min="1" max="31" required placeholder="5" style={S}/>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }}>Dia fechamento</label>
                    <input value={fecha} onChange={e => setFecha(e.target.value)} type="number" min="1" max="31" required placeholder="28" style={S}/>
                  </div>
                </div>
              </>)}
              <button type="submit" disabled={loading} style={{ padding: '13px', borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Salvando...' : 'Salvar cofre'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
