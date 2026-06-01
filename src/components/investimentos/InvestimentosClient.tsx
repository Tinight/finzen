'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import React, { useState, useMemo } from 'react'
import type { Investimento, Cofre, TipoInvestimento } from '@/types'
import { formatMoeda, formatMoedaCurto } from '@/lib/utils'
import { api } from '@/lib/api'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'

interface Props {
  investimentosIniciais: Investimento[]
  cofres: Cofre[]
}

const TIPO_INV_CONFIG: Record<TipoInvestimento, { label: string; icone: string; cor: string }> = {
  renda_fixa:  { label: 'Renda Fixa',    icone: '🏛️', cor: '#00d4ff' },
  acoes:       { label: 'Ações',          icone: '📊', cor: '#9b6dff' },
  fii:         { label: 'FII',            icone: '🏢', cor: '#ff9f43' },
  tesouro:     { label: 'Tesouro Direto', icone: '🇧🇷', cor: '#00e5a0' },
  cripto:      { label: 'Cripto',         icone: '₿',  cor: '#ffd166' },
  outro:       { label: 'Outro',          icone: '📦', cor: '#64748b' },
}

const CORES = ['#00D4FF', '#9B6DFF', '#FF9F43', '#00E5A0', '#FFD166', '#FF4060']

export default function InvestimentosClient({ investimentosIniciais, cofres }: Props) {
  const [investimentos, setInvestimentos] = useState(investimentosIniciais)
  const [showForm, setShowForm] = useState(false)
  const [showAporte, setShowAporte] = useState<Investimento | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)

  // Form novo investimento
  const [nome, setNome] = useState('')
  const [ticker, setTicker] = useState('')
  const [tipo, setTipo] = useState<TipoInvestimento>('renda_fixa')
  const [cofreId, setCofreId] = useState(cofres[0]?.id || '')
  const [valorAporte, setValorAporte] = useState('')
  const [qtd, setQtd] = useState('')
  const [preco, setPreco] = useState('')

  // Form aporte
  const [aCofreId, setACofreId] = useState(cofres[0]?.id || '')
  const [aValor, setAValor] = useState('')
  const [aQtd, setAQtd] = useState('')
  const [aPreco, setAPreco] = useState('')

  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  const totalAportado = useMemo(() => investimentos.reduce((a, i) => a + i.saldo_aportado, 0), [investimentos])
  const totalAtual = useMemo(() => investimentos.reduce((a, i) => a + i.saldo_atual, 0), [investimentos])
  const rentabilidade = totalAportado > 0 ? ((totalAtual - totalAportado) / totalAportado) * 100 : 0

  const porTipo = useMemo(() => {
    const mapa: Record<string, number> = {}
    investimentos.forEach(i => { mapa[i.tipo] = (mapa[i.tipo] || 0) + i.saldo_atual })
    return Object.entries(mapa).map(([t, v]) => ({ tipo: t as TipoInvestimento, valor: v, label: TIPO_INV_CONFIG[t as TipoInvestimento].label }))
  }, [investimentos])

  async function salvarNovo(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    try {
      const { investimento } = await api.criarInvestimento({
        nome, ticker: ticker || null, tipo,
        cofre_id: cofreId,
        valor_aporte: parseFloat(valorAporte),
        quantidade: qtd ? parseFloat(qtd) : null,
        preco_unitario: preco ? parseFloat(preco) : null,
      })
      setInvestimentos(prev => [investimento, ...prev])
      setShowForm(false)
      setNome(''); setTicker(''); setValorAporte(''); setQtd(''); setPreco('')
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function salvarAporte(e: React.FormEvent) {
    e.preventDefault()
    if (!showAporte) return
    setLoading(true); setErro('')
    try {
      const { investimento } = await api.aportarInvestimento({
        id: showAporte.id,
        cofre_origem_id: aCofreId,
        valor_aporte: parseFloat(aValor),
        quantidade: aQtd ? parseFloat(aQtd) : null,
        preco_unitario: aPreco ? parseFloat(aPreco) : null,
      })
      setInvestimentos(prev => prev.map(i => i.id === investimento.id ? investimento : i))
      setShowAporte(null)
      setAValor(''); setAQtd(''); setAPreco('')
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleExcluir(id: string) {
    setLoading(true)
    try {
      await api.excluirInvestimento(id)
      setInvestimentos(prev => prev.filter(i => i.id !== id))
      setExcluindo(null)
    } catch (err: any) {
      alert('Erro: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const S: React.CSSProperties = { width: '100%', padding: '11px 14px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
  const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }
  const tooltipStyle = { background: '#0d1220', border: '1px solid #1a2540', borderRadius: 8, fontSize: 12 }

  return (
    <div style={{ padding: 32, maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Investimentos</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Carteira de Investimentos</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00e5a0', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo investimento</button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Investido', valor: formatMoeda(totalAportado), cor: '#00d4ff' },
          { label: 'Valor Atual', valor: formatMoeda(totalAtual), cor: '#00e5a0' },
          { label: 'Rentabilidade', valor: `${rentabilidade >= 0 ? '+' : ''}${rentabilidade.toFixed(2)}%`, cor: rentabilidade >= 0 ? '#00e5a0' : '#ff4060' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {investimentos.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 56, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>📈</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Nenhum investimento ainda</div>
          <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 20 }}>Registre ações, fundos, renda fixa e mais</div>
          <button onClick={() => setShowForm(true)} style={{ padding: '10px 22px', borderRadius: 12, border: '1px solid #00e5a044', background: '#00e5a018', color: '#00e5a0', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Adicionar primeiro investimento</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16 }}>
          {/* Gráfico por tipo */}
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Alocação por Tipo</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={porTipo} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={3} dataKey="valor" nameKey="label">
                  {porTipo.map((t, i) => <Cell key={i} fill={TIPO_INV_CONFIG[t.tipo].cor} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatMoeda(v)} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              {porTipo.map((t, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#8ba4c8' }}><span style={{ color: TIPO_INV_CONFIG[t.tipo].cor }}>●</span> {TIPO_INV_CONFIG[t.tipo].icone} {t.label}</span>
                  <span style={{ fontWeight: 600 }}>{totalAtual > 0 ? Math.round(t.valor / totalAtual * 100) : 0}% · {formatMoedaCurto(t.valor)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Lista de investimentos */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {investimentos.map(inv => {
              const config = TIPO_INV_CONFIG[inv.tipo]
              const rent = inv.saldo_aportado > 0 ? ((inv.saldo_atual - inv.saldo_aportado) / inv.saldo_aportado) * 100 : 0
              const numAportes = inv.aportes?.length || 0
              return (
                <div key={inv.id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: config.cor + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{config.icone}</div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{inv.nome}{inv.ticker && <span style={{ fontSize: 11, color: '#5a7aa8', marginLeft: 6 }}>[{inv.ticker}]</span>}</div>
                        <div style={{ fontSize: 11, color: '#5a7aa8' }}>{config.label} · {inv.cofre?.nome} · {numAportes} aporte{numAportes !== 1 ? 's' : ''}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 17, fontWeight: 700, color: config.cor }}>{formatMoeda(inv.saldo_atual)}</div>
                      <div style={{ fontSize: 11, color: rent >= 0 ? '#00e5a0' : '#ff4060', fontWeight: 600 }}>{rent >= 0 ? '+' : ''}{rent.toFixed(2)}%</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTop: '1px solid #1a2540' }}>
                    <span style={{ fontSize: 11, color: '#5a7aa8' }}>Investido: <span style={{ color: '#8ba4c8' }}>{formatMoeda(inv.saldo_aportado)}</span></span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => { setShowAporte(inv); setACofreId(cofres[0]?.id || ''); setAValor(''); setAQtd(''); setAPreco(''); setErro('') }}
                        style={{ padding: '6px 14px', borderRadius: 8, background: config.cor + '18', border: `1px solid ${config.cor}40`, color: config.cor, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >+ Aportar</button>
                      <button
                        onClick={() => setExcluindo(inv.id)}
                        style={{ width: 28, height: 28, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >🗑</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Modal novo investimento */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 460, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Novo Investimento</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvarNovo} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={L}>Tipo</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {(Object.entries(TIPO_INV_CONFIG) as [TipoInvestimento, typeof TIPO_INV_CONFIG[TipoInvestimento]][]).map(([k, v]) => (
                    <button key={k} type="button" onClick={() => setTipo(k)}
                      style={{ padding: '9px 8px', borderRadius: 10, border: `1px solid ${tipo === k ? v.cor + '60' : '#1a2540'}`, background: tipo === k ? v.cor + '18' : '#111827', color: tipo === k ? v.cor : '#8ba4c8', fontSize: 12, cursor: 'pointer' }}>
                      {v.icone} {v.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Nome</label><input value={nome} onChange={e => setNome(e.target.value)} required placeholder="Tesouro IPCA+..." style={S} /></div>
                <div><label style={L}>Ticker (opcional)</label><input value={ticker} onChange={e => setTicker(e.target.value)} placeholder="PETR4, BTC..." style={S} /></div>
              </div>
              <div>
                <label style={L}>Cofre de origem</label>
                <select value={cofreId} onChange={e => setCofreId(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome} — {formatMoeda(c.saldo_atual)}</option>)}
                </select>
              </div>
              <div><label style={L}>Valor do aporte inicial</label><CurrencyInput value={valorAporte} onChange={(v) => setValorAporte(v)} placeholder="0,00" style={S} required /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Quantidade (opcional)</label><input value={qtd} onChange={e => setQtd(e.target.value)} type="number" step="any" placeholder="0" style={S} /></div>
                <div><label style={L}>Preço unitário (opcional)</label><input value={preco} onChange={e => setPreco(e.target.value)} type="number" step="0.0001" placeholder="0,00" style={S} /></div>
              </div>
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00e5a0', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Criando...' : 'Criar investimento'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal aporte */}
      {showAporte && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 420, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Novo Aporte</div>
                <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>{showAporte.nome}</div>
              </div>
              <button onClick={() => setShowAporte(null)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvarAporte} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={L}>Cofre de origem</label>
                <select value={aCofreId} onChange={e => setACofreId(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome} — {formatMoeda(c.saldo_atual)}</option>)}
                </select>
              </div>
              <div><label style={L}>Valor do aporte</label><CurrencyInput value={aValor} onChange={(v) => setAValor(v)} placeholder="0,00" style={S} required /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Quantidade (opcional)</label><input value={aQtd} onChange={e => setAQtd(e.target.value)} type="number" step="any" placeholder="0" style={S} /></div>
                <div><label style={L}>Preço unitário (opcional)</label><input value={aPreco} onChange={e => setAPreco(e.target.value)} type="number" step="0.0001" placeholder="0,00" style={S} /></div>
              </div>
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00e5a0', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Aportando...' : 'Confirmar aporte'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirmar exclusão */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 340, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Remover investimento?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>O histórico de aportes será mantido.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setExcluindo(null)} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => handleExcluir(excluindo)} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{loading ? '...' : 'Remover'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
