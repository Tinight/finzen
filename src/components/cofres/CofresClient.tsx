'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import React, { useState } from 'react'
import type { Cofre, TipoCofre } from '@/types'
import { formatMoeda, ICONES_COFRE, LABELS_COFRE, getCartaoDetalhe } from '@/lib/utils'
import { api } from '@/lib/api'

export default function CofresClient({ cofresIniciais }: { cofresIniciais: Cofre[] }) {
  const [cofres, setCofres] = useState<Cofre[]>(cofresIniciais)
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<Cofre | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const [tipo, setTipo] = useState<TipoCofre>('banco')
  const [nome, setNome] = useState('')
  const [saldo, setSaldo] = useState('')
  const [limite, setLimite] = useState('')
  const [venc, setVenc] = useState('')
  const [fecha, setFecha] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  const patrimonio = cofres.reduce((a, c) => a + c.saldo_atual, 0)
  const totalAtivos = cofres.filter(c => c.saldo_atual > 0).reduce((a, c) => a + c.saldo_atual, 0)
  const totalDividas = Math.abs(cofres.filter(c => c.saldo_atual < 0).reduce((a, c) => a + c.saldo_atual, 0))

  const grupos = [
    { tipo: 'banco', label: 'Contas Bancárias', cor: '#00d4ff' },
    { tipo: 'cartao', label: 'Cartões de Crédito', cor: '#9b6dff' },
    { tipo: 'corretora', label: 'Investimentos', cor: '#00e5a0' },
    { tipo: 'dinheiro', label: 'Dinheiro Físico', cor: '#ffd166' },
  ] as const

  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<string | null>(null)

  function handleDragStart(id: string) { setDragging(id) }
  function handleDragOver(e: React.DragEvent, id: string) { e.preventDefault(); setDragOver(id) }
  async function handleDrop(targetId: string) {
    if (!dragging || dragging === targetId) { setDragging(null); setDragOver(null); return }
    const dragIdx = cofres.findIndex(c => c.id === dragging)
    const targetIdx = cofres.findIndex(c => c.id === targetId)
    const novaLista = [...cofres]
    const [removed] = novaLista.splice(dragIdx, 1)
    novaLista.splice(targetIdx, 0, removed)
    setCofres(novaLista)
    setDragging(null); setDragOver(null)
    // Salvar nova ordem
    await Promise.all(novaLista.map((c, i) => api.editarCofre({ id: c.id, ordem: i + 1 })))
  }

  function abrirNovo() {
    setEditando(null)
    setTipo('banco'); setNome(''); setSaldo(''); setLimite(''); setVenc(''); setFecha('')
    setErro('')
    setShowForm(true)
  }

  function abrirEditar(c: Cofre) {
    setEditando(c)
    setTipo(c.tipo)
    setNome(c.nome)
    setSaldo(String(c.saldo_inicial))
    const det = getCartaoDetalhe(c)
    if (det) {
      setLimite(String(det.limite_total))
      setVenc(String(det.dia_vencimento))
      setFecha(String(det.dia_fechamento))
    }
    setErro('')
    setShowForm(true)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    try {
      if (editando) {
        const det = getCartaoDetalhe(editando)
        const { cofre } = await api.editarCofre({
          id: editando.id,
          nome,
          cor: editando.cor,
          icone: editando.icone,
          limite_total: tipo === 'cartao' ? parseFloat(limite) : undefined,
          dia_vencimento: tipo === 'cartao' ? parseInt(venc) : undefined,
          dia_fechamento: tipo === 'cartao' ? parseInt(fecha) : undefined,
        })
        setCofres(prev => prev.map(c => c.id === cofre.id ? { ...c, ...cofre } : c))
      } else {
        const { cofre } = await api.criarCofre({
          nome, tipo,
          saldo_inicial: parseFloat(saldo) || 0,
          icone: ICONES_COFRE[tipo],
          limite_total: tipo === 'cartao' ? parseFloat(limite) : undefined,
          dia_vencimento: tipo === 'cartao' ? parseInt(venc) : undefined,
          dia_fechamento: tipo === 'cartao' ? parseInt(fecha) : undefined,
        })
        setCofres(prev => [...prev, cofre])
      }
      setShowForm(false)
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleExcluir(id: string) {
    setLoading(true)
    try {
      await api.excluirCofre(id)
      setCofres(prev => prev.filter(c => c.id !== id))
      setExcluindo(null)
    } catch (err: any) {
      alert('Erro ao excluir: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const S: React.CSSProperties = { width: '100%', padding: '11px 14px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
  const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.8 }

  return (
    <div style={{ padding: 32, maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Cofres</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Onde está cada real</div>
        </div>
        <button onClick={abrirNovo} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo cofre</button>
      </div>

      <div style={{ background: 'linear-gradient(135deg, #091428, #0d1f3c)', border: '1px solid #00d4ff22', borderRadius: 18, padding: '24px 28px', marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Patrimônio Líquido</div>
          <div style={{ fontSize: 'clamp(20px, 5vw, 38px)', fontWeight: 800, color: '#00d4ff', letterSpacing: -1, wordBreak: 'break-all' }}>{formatMoeda(patrimonio)}</div>
        </div>
        <div style={{ display: 'flex', gap: 32 }}>
          <div><div style={{ fontSize: 11, color: '#5a7aa8', marginBottom: 4 }}>↑ Ativos</div><div style={{ fontSize: 20, fontWeight: 700, color: '#00e5a0' }}>{formatMoeda(totalAtivos)}</div></div>
          <div><div style={{ fontSize: 11, color: '#5a7aa8', marginBottom: 4 }}>↓ Dívidas</div><div style={{ fontSize: 20, fontWeight: 700, color: '#ff4060' }}>{formatMoeda(totalDividas)}</div></div>
        </div>
      </div>

      {grupos.map(g => {
        const lista = cofres.filter(c => c.tipo === g.tipo)
        if (lista.length === 0) return null
        return (
          <div key={g.tipo} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 12 }}>{g.label}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }} className='grid-cofres-kpis'>
              {lista.map(c => {
                const det = getCartaoDetalhe(c)
                return (
                  <div key={c.id}
                    draggable
                    onDragStart={() => handleDragStart(c.id)}
                    onDragOver={e => handleDragOver(e, c.id)}
                    onDrop={() => handleDrop(c.id)}
                    onDragEnd={() => { setDragging(null); setDragOver(null) }}
                    style={{ background: '#0d1220', border: `1px solid ${dragOver === c.id ? '#00d4ff60' : '#1a2540'}`, borderRadius: 16, padding: 18, position: 'relative', cursor: 'grab', opacity: dragging === c.id ? 0.5 : 1, transition: 'all 0.15s' }}>
                    {/* Ações */}
                    <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 6 }}>
                      <button onClick={() => abrirEditar(c)} style={{ width: 26, height: 26, borderRadius: 7, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Editar">✏️</button>
                      <button onClick={() => setExcluindo(c.id)} style={{ width: 26, height: 26, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Excluir">🗑</button>
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: (c.cor || g.cor) + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{c.icone}</div>
                    </div>
                    <div style={{ fontSize: 12, color: '#8ba4c8', marginBottom: 4 }}>{c.nome}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: c.saldo_atual >= 0 ? g.cor : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</div>
                    {det && (
                      <div style={{ marginTop: 12 }}>
                        <div style={{ height: 4, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.min(Math.abs(c.saldo_atual) / det.limite_total * 100, 100)}%`, background: g.cor }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#5a7aa8', marginTop: 4 }}>
                          <span>Fatura: {formatMoeda(Math.abs(c.saldo_atual))}</span>
                          <span>Limite: {formatMoeda(det.limite_total)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {cofres.length === 0 && (
        <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏦</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Nenhum cofre cadastrado</div>
          <div style={{ fontSize: 13 }}>Adicione seus bancos, cartões e investimentos</div>
        </div>
      )}

      {/* Modal criar/editar cofre */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 440, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{editando ? 'Editar Cofre' : 'Novo Cofre'}</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!editando && (
                <div>
                  <label style={L}>Tipo</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                    {(['banco', 'cartao', 'corretora', 'dinheiro'] as const).map(t => (
                      <button key={t} type="button" onClick={() => setTipo(t)} style={{ padding: 10, borderRadius: 10, border: `1px solid ${tipo === t ? '#00d4ff60' : '#1a2540'}`, background: tipo === t ? '#00d4ff18' : '#111827', color: tipo === t ? '#00d4ff' : '#8ba4c8', fontSize: 12, cursor: 'pointer' }}>
                        {ICONES_COFRE[t]} {LABELS_COFRE[t]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div><label style={L}>Nome</label><input value={nome} onChange={e => setNome(e.target.value)} required placeholder={tipo === 'banco' ? 'Bradesco C/C' : tipo === 'cartao' ? 'Nubank' : tipo === 'corretora' ? 'XP' : 'Carteira'} style={S} /></div>
              {!editando && (
                <div><label style={L}>Saldo atual</label><CurrencyInput value={saldo} onChange={(v) => setSaldo(v)} placeholder="0,00" style={S} /></div>
              )}
              {tipo === 'cartao' && (
                <>
                  <div><label style={L}>Limite total</label><CurrencyInput value={limite} onChange={(v) => setLimite(v)} placeholder="5000,00" style={S} /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div><label style={L}>Dia vencimento</label><input value={venc} onChange={e => setVenc(e.target.value)} type="number" min="1" max="31" placeholder="5" style={S} /></div>
                    <div><label style={L}>Dia fechamento</label><input value={fecha} onChange={e => setFecha(e.target.value)} type="number" min="1" max="31" placeholder="28" style={S} /></div>
                  </div>
                </>
              )}
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar cofre'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal confirmar exclusão cofre */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 360, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Excluir cofre?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>O cofre ficará inativo. Os lançamentos vinculados serão mantidos.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setExcluindo(null)} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => handleExcluir(excluindo)} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{loading ? 'Excluindo...' : 'Excluir'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
