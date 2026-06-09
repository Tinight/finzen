'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import React, { useState, useMemo } from 'react'
import type { Meta, Categoria, TipoMeta, PeriodoMeta } from '@/types'
import { formatMoeda } from '@/lib/utils'
import { api } from '@/lib/api'

interface LancSimples {
  valor: number
  natureza: string
  categoria_id?: string
  data_lancamento: string
}

interface Props {
  metasIniciais: Meta[]
  lancamentosMes: LancSimples[]
  categorias: Categoria[]
}

const TIPO_META_CONFIG: Record<TipoMeta, { label: string; icone: string; cor: string; desc: string }> = {
  gasto:       { label: 'Limite de Gasto',    icone: '🛒', cor: '#ff4060', desc: 'Limite máximo para gastar' },
  investimento:{ label: 'Meta de Investimento',icone: '📈', cor: '#00e5a0', desc: 'Quanto investir no período' },
  patrimonio:  { label: 'Meta de Patrimônio', icone: '🏆', cor: '#00d4ff', desc: 'Patrimônio total a atingir' },
  poupanca:    { label: 'Meta de Poupança',   icone: '💰', cor: '#ff9f43', desc: 'Quanto economizar' },
}

const PERIODO_LABEL: Record<PeriodoMeta, string> = {
  mensal: 'Mensal', anual: 'Anual', unico: 'Único',
}

export default function MetasClient({ metasIniciais, lancamentosMes, categorias }: Props) {
  const [metas, setMetas] = useState(metasIniciais)
  const [showForm, setShowForm] = useState(false)
  const [tipo, setTipo] = useState<TipoMeta>('gasto')
  const [descricao, setDescricao] = useState('')
  const [valorMeta, setValorMeta] = useState('')
  const [periodo, setPeriodo] = useState<PeriodoMeta>('mensal')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0])
  const [dataFim, setDataFim] = useState('')
  const [catId, setCatId] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [excluindo, setExcluindo] = useState<string | null>(null)

  // Calcula progresso de cada meta com base nos lançamentos do mês
  const progressos = useMemo(() => {
    const totalGastos = lancamentosMes.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
    const totalReceitas = lancamentosMes.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
    const totalInvest = lancamentosMes.filter(l => l.natureza === 'saida' && l.categoria_id).reduce((a, l) => a + l.valor, 0)
    const poupanca = totalReceitas - totalGastos

    return metas.reduce((acc, m) => {
      let atual = 0
      if (m.tipo === 'gasto') {
        if (m.categoria_id) {
          atual = lancamentosMes.filter(l => l.natureza === 'saida' && l.categoria_id === m.categoria_id).reduce((a, l) => a + l.valor, 0)
        } else {
          atual = totalGastos
        }
      } else if (m.tipo === 'investimento') {
        atual = totalInvest
      } else if (m.tipo === 'poupanca') {
        atual = Math.max(0, poupanca)
      } else if (m.tipo === 'patrimonio') {
        atual = 0 // patrimônio vem dos cofres, não calculado aqui
      }
      acc[m.id] = atual
      return acc
    }, {} as Record<string, number>)
  }, [metas, lancamentosMes])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    try {
      const { meta } = await api.criarMeta({
        tipo, descricao,
        valor_meta: parseFloat(valorMeta),
        periodo,
        data_inicio: dataInicio,
        data_fim: dataFim || null,
        categoria_id: catId || null,
      })
      setMetas(prev => [meta, ...prev])
      setShowForm(false)
      setDescricao(''); setValorMeta(''); setCatId(''); setDataFim('')
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleExcluir(id: string) {
    setLoading(true)
    try {
      await api.excluirMeta(id)
      setMetas(prev => prev.filter(m => m.id !== id))
      setExcluindo(null)
    } catch (err: any) {
      alert('Erro: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const S: React.CSSProperties = { width: '100%', padding: '11px 14px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
  const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }

  const catsFiltradas = categorias.filter(c => {
    if (tipo === 'gasto') return c.tipo === 'gasto'
    if (tipo === 'investimento') return c.tipo === 'investimento'
    return false
  })

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Metas</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Seus Objetivos</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Nova meta</button>
      </div>

      {metas.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 56, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 14 }}>🎯</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Nenhuma meta ainda</div>
          <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 20 }}>Defina limites de gastos, metas de investimento ou poupança</div>
          <button onClick={() => setShowForm(true)} style={{ padding: '10px 22px', borderRadius: 12, border: '1px solid #00d4ff44', background: '#00d4ff18', color: '#00d4ff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Criar primeira meta</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          {metas.map(m => {
            const config = TIPO_META_CONFIG[m.tipo]
            const atual = progressos[m.id] || 0
            const pct = Math.min((atual / m.valor_meta) * 100, 100)
            const excedeu = m.tipo === 'gasto' && atual > m.valor_meta
            const corBarra = excedeu ? '#ff4060' : config.cor

            return (
              <div key={m.id} style={{ background: '#0d1220', border: `1px solid ${excedeu ? '#ff406040' : '#1a2540'}`, borderRadius: 16, padding: 22, position: 'relative' }}>
                {/* Botão excluir */}
                <button onClick={() => setExcluindo(m.id)} style={{ position: 'absolute', top: 14, right: 14, width: 26, height: 26, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🗑</button>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: config.cor + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{config.icone}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{m.descricao}</div>
                    <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>
                      {config.label} · {PERIODO_LABEL[m.periodo]}
                      {m.categoria && ` · ${m.categoria.icone} ${m.categoria.nome}`}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
                  <span style={{ color: '#8ba4c8' }}>
                    {m.tipo === 'gasto' ? 'Gasto: ' : m.tipo === 'poupanca' ? 'Economizado: ' : 'Progresso: '}
                    <span style={{ color: excedeu ? '#ff4060' : '#e8f0ff', fontWeight: 600 }}>{formatMoeda(atual)}</span>
                  </span>
                  <span style={{ color: '#5a7aa8' }}>Meta: <span style={{ color: config.cor, fontWeight: 600 }}>{formatMoeda(m.valor_meta)}</span></span>
                </div>

                <div style={{ height: 8, background: '#1a2540', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: corBarra, borderRadius: 4, transition: 'width 0.5s ease' }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: corBarra, fontWeight: 600 }}>{Math.round(pct)}%</span>
                  {excedeu && <span style={{ color: '#ff4060', fontWeight: 600 }}>⚠️ Limite excedido em {formatMoeda(atual - m.valor_meta)}</span>}
                  {!excedeu && m.tipo === 'gasto' && <span style={{ color: '#5a7aa8' }}>Disponível: {formatMoeda(m.valor_meta - atual)}</span>}
                  {!excedeu && m.tipo !== 'gasto' && <span style={{ color: '#5a7aa8' }}>Faltam: {formatMoeda(m.valor_meta - atual)}</span>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal nova meta */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 460, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Nova Meta</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Tipo */}
              <div>
                <label style={L}>Tipo de Meta</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {(Object.entries(TIPO_META_CONFIG) as [TipoMeta, typeof TIPO_META_CONFIG[TipoMeta]][]).map(([k, v]) => (
                    <button key={k} type="button" onClick={() => { setTipo(k); setCatId('') }}
                      style={{ padding: '10px 12px', borderRadius: 10, border: `1px solid ${tipo === k ? v.cor + '60' : '#1a2540'}`, background: tipo === k ? v.cor + '18' : '#111827', color: tipo === k ? v.cor : '#8ba4c8', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}>
                      {v.icone} {v.label}
                    </button>
                  ))}
                </div>
              </div>
              <div><label style={L}>Descrição</label><input value={descricao} onChange={e => setDescricao(e.target.value)} required placeholder="Ex: Limite de alimentação" style={S} /></div>
              <div><label style={L}>Valor da Meta</label><CurrencyInput value={valorMeta} onChange={(v) => setValorMeta(v)} placeholder="0,00" style={S} /></div>
              <div>
                <label style={L}>Período</label>
                <select value={periodo} onChange={e => setPeriodo(e.target.value as PeriodoMeta)} style={{ ...S, appearance: 'none' }}>
                  <option value="mensal">Mensal</option>
                  <option value="anual">Anual</option>
                  <option value="unico">Único (data a data)</option>
                </select>
              </div>
              {catsFiltradas.length > 0 && (
                <div>
                  <label style={L}>Categoria (opcional)</label>
                  <select value={catId} onChange={e => setCatId(e.target.value)} style={{ ...S, appearance: 'none' }}>
                    <option value="">Todas as categorias</option>
                    {catsFiltradas.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                  </select>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Data início</label><input value={dataInicio} onChange={e => setDataInicio(e.target.value)} type="date" required style={S} /></div>
                <div><label style={L}>Data fim (opcional)</label><input value={dataFim} onChange={e => setDataFim(e.target.value)} type="date" style={S} /></div>
              </div>
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Salvando...' : 'Criar meta'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirmar exclusão */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 340, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Excluir meta?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>Essa ação não pode ser desfeita.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setExcluindo(null)} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => handleExcluir(excluindo)} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{loading ? '...' : 'Excluir'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
