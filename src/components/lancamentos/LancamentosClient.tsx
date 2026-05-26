'use client'
import React, { useState } from 'react'
import type { Lancamento, Cofre, Categoria } from '@/types'
import { formatMoeda, formatDataCurta, CORES_TIPO, LABELS_TIPO } from '@/lib/utils'
import { api } from '@/lib/api'
import AssistenteIA from '@/components/ia/AssistenteIA'

interface Props {
  lancamentosIniciais: Lancamento[]
  cofres: Cofre[]
  categorias: Categoria[]
}

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'pix', label: 'PIX' },
  { id: 'debito', label: 'Débito' },
  { id: 'credito', label: 'Crédito' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'receita', label: 'Receitas' },
  { id: 'investimento', label: 'Investimentos' },
]

export default function LancamentosClient({ lancamentosIniciais, cofres, categorias }: Props) {
  const [lancamentos, setLancamentos] = useState(lancamentosIniciais)
  const [filtro, setFiltro] = useState('todos')
  const [showIA, setShowIA] = useState(false)
  const [editando, setEditando] = useState<Lancamento | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const [loadingAcao, setLoadingAcao] = useState(false)

  const filtrados = filtro === 'todos' ? lancamentos : lancamentos.filter(l => l.tipo_movimento === filtro)
  const totalEntrada = filtrados.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const totalSaida = filtrados.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)

  async function handleExcluir(id: string) {
    setLoadingAcao(true)
    try {
      await api.excluirLancamento(id)
      setLancamentos(prev => prev.filter(l => l.id !== id))
      setExcluindo(null)
    } catch (e: any) {
      alert('Erro ao excluir: ' + e.message)
    } finally {
      setLoadingAcao(false)
    }
  }

  return (
    <div style={{ padding: 32, maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Lançamentos</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Rastreamento Completo</div>
        </div>
        <button onClick={() => setShowIA(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo lançamento</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Total que entrou', valor: formatMoeda(totalEntrada), cor: '#00e5a0' },
          { label: 'Total que saiu', valor: formatMoeda(totalSaida), cor: '#ff4060' },
          { label: 'Saldo do período', valor: formatMoeda(totalEntrada - totalSaida), cor: '#00d4ff' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '16px 18px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {FILTROS.map(f => (
          <button key={f.id} onClick={() => setFiltro(f.id)} style={{ padding: '7px 16px', borderRadius: 20, cursor: 'pointer', background: filtro === f.id ? '#00d4ff22' : '#0d1220', border: `1px solid ${filtro === f.id ? '#00d4ff60' : '#1a2540'}`, color: filtro === f.id ? '#00d4ff' : '#5a7aa8', fontSize: 12 }}>{f.label}</button>
        ))}
      </div>

      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 80px', padding: '12px 20px', background: '#111827', borderBottom: '1px solid #1a2540' }}>
          {['Descrição', 'Tipo', 'Origem / Destino', 'Categoria', 'Valor', ''].map((h, i) => (
            <div key={i} style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1, textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>

        {filtrados.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8', fontSize: 13 }}>Nenhum lançamento encontrado</div>
        ) : filtrados.map((l, i) => (
          <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 80px', padding: '13px 20px', alignItems: 'center', borderBottom: i < filtrados.length - 1 ? '1px solid #1a2540' : 'none', background: i % 2 === 0 ? 'transparent' : '#ffffff03' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{l.categoria?.icone || '💸'}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                <div style={{ fontSize: 10, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)}</div>
              </div>
            </div>
            <div><span style={{ background: (CORES_TIPO[l.tipo_movimento] || '#64748B') + '22', color: CORES_TIPO[l.tipo_movimento] || '#64748B', padding: '3px 10px', borderRadius: 20, fontSize: 11 }}>{LABELS_TIPO[l.tipo_movimento]}</span></div>
            <div style={{ fontSize: 12, color: '#8ba4c8' }}>{l.cofre_origem?.nome || ''}{l.cofre_destino ? ` → ${l.cofre_destino.nome}` : ''}</div>
            <div style={{ fontSize: 12, color: '#8ba4c8' }}>{l.categoria?.icone} {l.categoria?.nome || '—'}</div>
            <div style={{ fontSize: 13, fontWeight: 600, textAlign: 'right', color: l.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>{l.natureza === 'entrada' ? '+' : ''}{formatMoeda(l.valor)}</div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setExcluindo(l.id)}
                style={{ width: 28, height: 28, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="Excluir"
              >🗑</button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal de confirmação de exclusão */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 360, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗑️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Excluir lançamento?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>O saldo do cofre será automaticamente revertido.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setExcluindo(null)}
                style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}
              >Cancelar</button>
              <button
                onClick={() => handleExcluir(excluindo)}
                disabled={loadingAcao}
                style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >{loadingAcao ? 'Excluindo...' : 'Excluir'}</button>
            </div>
          </div>
        </div>
      )}

      {showIA && (
        <AssistenteIA
          cofres={cofres}
          categorias={categorias}
          onClose={() => setShowIA(false)}
          onSalvo={(novo) => { setLancamentos(prev => [novo, ...prev]); setShowIA(false) }}
        />
      )}
    </div>
  )
}
