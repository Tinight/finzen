'use client'
import React, { useState, useMemo } from 'react'
import type { Cofre, Lancamento, Categoria } from '@/types'
import { formatMoeda, formatMoedaCurto, formatDataCurta, CORES_TIPO, LABELS_TIPO, mesAtual, nomeMes } from '@/lib/utils'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import AssistenteIA from '@/components/ia/AssistenteIA'

interface Props {
  cofresIniciais: Cofre[]
  lancamentosIniciais: Lancamento[]
  categorias: Categoria[]
}

export default function DashboardClient({ cofresIniciais, lancamentosIniciais, categorias }: Props) {
  const [cofres, setCofres] = useState(cofresIniciais)
  const [lancamentos, setLancamentos] = useState(lancamentosIniciais)
  const [showIA, setShowIA] = useState(false)
  const { mes, ano } = mesAtual()

  const patrimonio = useMemo(() => cofres.reduce((a, c) => a + c.saldo_atual, 0), [cofres])
  const totalAtivos = useMemo(() => cofres.filter(c => c.saldo_atual > 0).reduce((a, c) => a + c.saldo_atual, 0), [cofres])
  const totalDividas = useMemo(() => Math.abs(cofres.filter(c => c.saldo_atual < 0).reduce((a, c) => a + c.saldo_atual, 0)), [cofres])
  const receitas = useMemo(() => lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0), [lancamentos])
  const gastos = useMemo(() => lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0), [lancamentos])
  const taxaPoup = receitas > 0 ? Math.round(((receitas - gastos) / receitas) * 100) : 0

  const porCategoria = useMemo(() => {
    const mapa: Record<string, { categoria: Partial<Categoria> | null; valor: number }> = {}
    lancamentos.filter(l => l.natureza === 'saida').forEach(l => {
      const key = l.categoria_id || 'outros'
      if (!mapa[key]) mapa[key] = { categoria: l.categoria || null, valor: 0 }
      mapa[key].valor += l.valor
    })
    return Object.values(mapa).sort((a, b) => b.valor - a.valor).slice(0, 5)
  }, [lancamentos])

  const CORES = ['#00D4FF', '#9B6DFF', '#FF9F43', '#00E5A0', '#FFD166']

  const KPIs = [
    { label: 'Patrimônio Líquido', valor: formatMoeda(patrimonio), cor: '#00d4ff', sub: 'total atual' },
    { label: 'Total em Ativos', valor: formatMoeda(totalAtivos), cor: '#00e5a0', sub: 'contas + investimentos' },
    { label: 'Dívidas Abertas', valor: formatMoeda(totalDividas), cor: '#ff4060', sub: 'cartões e financiamentos' },
    { label: 'Taxa de Poupança', valor: `${taxaPoup}%`, cor: '#ff9f43', sub: 'do que entrou este mês' },
  ]

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Visão Geral</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{nomeMes(mes)} de {ano}</div>
        </div>
        <button onClick={() => setShowIA(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 12, background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          ✦ Registrar lançamento
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {KPIs.map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 20 }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>{k.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: k.cor, marginBottom: 4 }}>{k.valor}</div>
            <div style={{ fontSize: 11, color: '#5a7aa8' }}>{k.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 18 }}>Meus Cofres</div>
          {cofres.length === 0 ? (
            <div style={{ color: '#5a7aa8', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nenhum cofre. Cadastre na aba Cofres.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cofres.slice(0, 5).map(c => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: (c.cor || '#00d4ff') + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{c.icone}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{c.nome}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'capitalize' }}>{c.tipo}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: c.saldo_atual >= 0 ? (c.cor || '#00d4ff') : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</div>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11, color: '#5a7aa8' }}>Patrimônio total</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#00d4ff' }}>{formatMoeda(patrimonio)}</span>
          </div>
        </div>

        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Gastos por Categoria</div>
          {porCategoria.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ResponsiveContainer width={130} height={130}>
                <PieChart>
                  <Pie data={porCategoria} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="valor">
                    {porCategoria.map((_, i) => <Cell key={i} fill={CORES[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatMoeda(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
                {porCategoria.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: CORES[i] }} />
                      <span style={{ fontSize: 12, color: '#8ba4c8' }}>{c.categoria?.icone} {c.categoria?.nome || 'Outros'}</span>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{formatMoedaCurto(c.valor)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ color: '#5a7aa8', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nenhum lançamento este mês</div>
          )}
        </div>
      </div>

      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Lançamentos Recentes</div>
          <a href="/lancamentos" style={{ fontSize: 12, color: '#00d4ff', textDecoration: 'none' }}>ver todos →</a>
        </div>
        {lancamentos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: '#5a7aa8', fontSize: 13 }}>Nenhum lançamento ainda. Clique em "Registrar lançamento" para começar!</div>
        ) : (
          lancamentos.slice(0, 8).map((l, i) => (
            <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 2fr 1fr 1fr', padding: 12, borderRadius: 8, background: i % 2 === 0 ? 'transparent' : '#ffffff04', alignItems: 'center' }}>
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
            </div>
          ))
        )}
      </div>

      {showIA && (
        <AssistenteIA
          cofres={cofres}
          categorias={categorias}
          onClose={() => setShowIA(false)}
          onSalvo={(novo) => {
            setLancamentos(prev => [novo, ...prev])
            setShowIA(false)
            // Atualiza saldo do cofre afetado
            setCofres(prev => prev.map(c => {
              if (c.id === novo.cofre_origem_id) return { ...c, saldo_atual: c.saldo_atual - novo.valor }
              if (c.id === novo.cofre_destino_id) return { ...c, saldo_atual: c.saldo_atual + novo.valor }
              return c
            }))
          }}
        />
      )}
    </div>
  )
}
