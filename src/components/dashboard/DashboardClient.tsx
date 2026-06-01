'use client'
import React, { useState, useMemo, useEffect } from 'react'
import type { Cofre, Lancamento, Categoria } from '@/types'
import { formatMoeda, formatMoedaCurto, formatDataCurta, CORES_TIPO, LABELS_TIPO, nomeMes } from '@/lib/utils'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts'
import AssistenteIA from '@/components/ia/AssistenteIA'
import { useConfig } from '@/lib/useConfig'
import Onboarding from '@/components/onboarding/Onboarding'
import { api } from '@/lib/api'

interface LancamentoSimples {
  id: string; valor: number; natureza: string; categoria_id?: string; categoria?: Partial<Categoria> | null
}

interface Props {
  cofresIniciais: Cofre[]
  lancamentosMes: LancamentoSimples[]
  lancamentosRecentes: Lancamento[]
  categorias: Categoria[]
  mesAtualNum: number
  anoAtual: number
  historicoMeses?: { label: string; receitas: number; gastos: number; saldo: number }[]
  parcelamentosAtivos?: any[]
  recorrenciasAtivas?: any[]
}

export default function DashboardClient({ cofresIniciais, lancamentosMes, lancamentosRecentes, categorias, mesAtualNum, anoAtual, historicoMeses = [], parcelamentosAtivos = [], recorrenciasAtivas = [] }: Props) {
  const [cofres, setCofres] = useState(cofresIniciais)
  const [recentes, setRecentes] = useState(lancamentosRecentes)
  const [mesList, setMesList] = useState(lancamentosMes)
  const config = useConfig()
  const [showIA, setShowIA] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  // Verificar se é primeiro acesso
  React.useEffect(() => {
    fetch('/api/v1/onboarding').then(r => r.json()).then(d => {
      if (!d.concluido) setShowOnboarding(true)
    }).catch(() => {})
  }, [])

  async function concluirOnboarding() {
    await fetch('/api/v1/onboarding', { method: 'POST' })
    setShowOnboarding(false)
  }
  const [cofreDetalhes, setCofreDetalhes] = useState<Cofre | null>(null)
  const [lancsCofre, setLancsCofre] = useState<Lancamento[]>([])
  const [loadingCofre, setLoadingCofre] = useState(false)
  const [comparativo, setComparativo] = useState<any>(null)

  const patrimonio = useMemo(() => cofres.reduce((a, c) => a + c.saldo_atual, 0), [cofres])
  const receitas = useMemo(() => mesList.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0), [mesList])
  const gastos = useMemo(() => mesList.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0), [mesList])
  const taxaPoup = receitas > 0 ? Math.round(((receitas - gastos) / receitas) * 100) : 0

  useEffect(() => {
    fetch(`/api/v1/dashboard?mes=${mesAtualNum}&ano=${anoAtual}`)
      .then(r => r.json()).then(setComparativo).catch(() => {})
  }, [mesAtualNum, anoAtual])

  const porCategoria = useMemo(() => {
    const mapa: Record<string, { categoria: Partial<Categoria> | null; valor: number }> = {}
    mesList.filter(l => l.natureza === 'saida').forEach(l => {
      const key = l.categoria_id || 'outros'
      if (!mapa[key]) mapa[key] = { categoria: l.categoria || null, valor: 0 }
      mapa[key].valor += l.valor
    })
    return Object.values(mapa).sort((a, b) => b.valor - a.valor).slice(0, 5)
  }, [mesList])

  const CORES = ['#00D4FF', '#9B6DFF', '#FF9F43', '#00E5A0', '#FFD166']

  function variacaoLabel(pct: number) {
    if (!pct || isNaN(pct)) return null
    const cor = pct > 0 ? '#ff4060' : '#00e5a0'
    const sinal = pct > 0 ? '↑' : '↓'
    return <span style={{ fontSize: 11, color: cor, marginLeft: 6 }}>{sinal}{Math.abs(pct).toFixed(0)}% vs mês ant.</span>
  }

  function handleSalvo(novo: any) {
    // Parcelamento: não tem data_lancamento nem natureza diretamente
    if (novo && novo.data_lancamento && novo.natureza) {
      // É um lançamento simples
      setRecentes(prev => [novo, ...prev].slice(0, 10))
      const mesLanc = new Date(novo.data_lancamento + 'T00:00:00').getMonth() + 1
      if (mesLanc === mesAtualNum) {
        setMesList(prev => [...prev, { id: novo.id, valor: novo.valor, natureza: novo.natureza, categoria_id: novo.categoria_id, categoria: novo.categoria }])
      }
      setCofres(prev => prev.map(c => {
        let s = c.saldo_atual
        if (novo.natureza === 'entrada' && c.id === novo.cofre_destino_id) s += novo.valor
        if (novo.natureza === 'saida' && c.id === novo.cofre_origem_id) s -= novo.valor
        if (novo.natureza === 'transferencia') {
          if (c.id === novo.cofre_origem_id) s -= novo.valor
          if (c.id === novo.cofre_destino_id) s += novo.valor
        }
        return s !== c.saldo_atual ? { ...c, saldo_atual: s } : c
      }))
    }
    // Para parcelamentos apenas fecha o modal
    setShowIA(false)
  }

  async function abrirCofre(cofre: Cofre) {
    setCofreDetalhes(cofre); setLoadingCofre(true); setLancsCofre([])
    try {
      const { lancamentos } = await api.listarLancamentos({ limit: 50 })
      setLancsCofre(lancamentos.filter((l: Lancamento) => l.cofre_origem_id === cofre.id || l.cofre_destino_id === cofre.id))
    } catch { setLancsCofre([]) }
    finally { setLoadingCofre(false) }
  }

  const previsaoFinal = comparativo ? gastos + (comparativo.previsaoGastosRestantes || 0) : gastos

  return (
    <div style={{ padding: '24px 24px 32px', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Visão Geral</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{nomeMes(mesAtualNum)} de {anoAtual}</div>
        </div>
        <button onClick={() => setShowIA(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 12, background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          ✦ Registrar lançamento
        </button>
      </div>

      {/* KPIs com comparativo */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }} className="grid-kpis">
        {[
          { label: 'Patrimônio Líquido', valor: formatMoeda(patrimonio), cor: '#00d4ff', sub: 'saldo total', variacao: null },
          { label: 'Receitas do Mês', valor: formatMoeda(receitas), cor: '#00e5a0', sub: nomeMes(mesAtualNum), variacao: comparativo?.variacaoReceitas },
          { label: 'Gastos do Mês', valor: formatMoeda(gastos), cor: '#ff4060', sub: nomeMes(mesAtualNum), variacao: comparativo?.variacaoGastos },
          { label: 'Taxa de Poupança', valor: `${taxaPoup}%`, cor: taxaPoup >= 20 ? '#00e5a0' : taxaPoup >= 10 ? '#ff9f43' : '#ff4060', sub: 'do que entrou', variacao: null },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 18px' }}>
            <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.cor, marginBottom: 4 }}>{config.mostrar_saldos ? k.valor : '••••'}</div>
            <div style={{ fontSize: 11, color: '#5a7aa8', display: 'flex', alignItems: 'center' }}>
              {k.sub}{k.variacao !== null && k.variacao !== undefined ? variacaoLabel(k.variacao) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Previsão do mês */}
      {comparativo?.previsaoGastosRestantes > 0 && (
        <div style={{ background: '#ff9f4310', border: '1px solid #ff9f4330', borderRadius: 12, padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>📅</span>
          <div>
            <span style={{ fontSize: 13, color: '#ff9f43', fontWeight: 600 }}>Previsão de fechamento: {formatMoeda(previsaoFinal)}</span>
            <span style={{ fontSize: 12, color: '#5a7aa8', marginLeft: 8 }}>({formatMoeda(comparativo.previsaoGastosRestantes)} em recorrências ainda não lançadas)</span>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }} className="grid-2col">
        {/* Cofres */}
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Meus Cofres <span style={{ fontSize: 11, color: '#5a7aa8', fontWeight: 400 }}>(clique para ver histórico)</span></div>
          {cofres.length === 0 ? (
            <div style={{ color: '#5a7aa8', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nenhum cofre cadastrado.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {cofres.slice(0, 6).map(c => (
                <div key={c.id} onClick={() => abrirCofre(c)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', borderRadius: 10, cursor: 'pointer', border: '1px solid transparent', transition: 'all 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#ffffff08', e.currentTarget.style.borderColor = '#1a2540')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent', e.currentTarget.style.borderColor = 'transparent')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: (c.cor || '#00d4ff') + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{c.icone}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{c.nome}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'capitalize' }}>{c.tipo}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: c.saldo_atual >= 0 ? (c.cor || '#00d4ff') : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</div>
                    <span style={{ fontSize: 10, color: '#5a7aa8' }}>›</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11, color: '#5a7aa8' }}>Patrimônio total</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#00d4ff' }}>{formatMoeda(patrimonio)}</span>
          </div>
        </div>

        {/* Gastos por categoria */}
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Gastos por Categoria — {nomeMes(mesAtualNum)}</div>
          {porCategoria.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={porCategoria} cx="50%" cy="50%" innerRadius={30} outerRadius={55} paddingAngle={3} dataKey="valor">
                    {porCategoria.map((_, i) => <Cell key={i} fill={CORES[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatMoeda(v)} contentStyle={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {porCategoria.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: CORES[i] }} />
                      <span style={{ fontSize: 12, color: '#8ba4c8' }}>{c.categoria?.icone} {c.categoria?.nome || 'Outros'}</span>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{formatMoedaCurto(c.valor)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ color: '#5a7aa8', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nenhum gasto registrado este mês</div>
          )}
        </div>
      </div>

      {/* Gráfico histórico */}
      {historicoMeses.length > 1 && (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22, marginBottom: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Evolução — Últimos meses</div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={historicoMeses}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="label" tick={{ fill: '#5a7aa8', fontSize: 11 }} />
              <YAxis tickFormatter={formatMoedaCurto} tick={{ fill: '#5a7aa8', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 8, fontSize: 12 }} formatter={(v: number) => formatMoeda(v)} />
              <Line type="monotone" dataKey="receitas" name="Receitas" stroke="#00e5a0" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="gastos" name="Gastos" stroke="#ff4060" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="saldo" name="Saldo" stroke="#00d4ff" strokeWidth={2} dot={{ fill: '#00d4ff', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Lançamentos recentes */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Lançamentos Recentes</div>
          <a href="/lancamentos" style={{ fontSize: 12, color: '#00d4ff', textDecoration: 'none' }}>ver todos →</a>
        </div>
        {recentes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: '#5a7aa8', fontSize: 13 }}>Nenhum lançamento ainda. Clique em "Registrar lançamento" para começar!</div>
        ) : (
          recentes.slice(0, 8).map((l, i) => (
            <div key={l.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: i < Math.min(recentes.length, 8) - 1 ? '1px solid #1a254022' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{(l.categoria as any)?.icone || '💸'}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                  <div style={{ fontSize: 11, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)} · {LABELS_TIPO[l.tipo_movimento]}</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: l.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>{l.natureza === 'entrada' ? '+' : ''}{formatMoeda(l.valor)}</div>
                <div style={{ fontSize: 11, color: '#5a7aa8' }}>{(l.categoria as any)?.nome || '—'}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Parcelamentos e Recorrências do mês */}
      {(parcelamentosAtivos.length > 0 || recorrenciasAtivas.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: parcelamentosAtivos.length > 0 && recorrenciasAtivas.length > 0 ? '1fr 1fr' : '1fr', gap: 16, marginTop: 0 }} className="grid-2col">
          {parcelamentosAtivos.length > 0 && (
            <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>📋 Parcelamentos Ativos</div>
                <a href="/parcelamentos" style={{ fontSize: 12, color: '#9b6dff', textDecoration: 'none' }}>ver todos →</a>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {parcelamentosAtivos.slice(0, 4).map((p: any) => {
                  const restantes = p.num_parcelas - p.parcelas_pagas
                  const pct = p.num_parcelas > 0 ? (p.parcelas_pagas / p.num_parcelas) * 100 : 0
                  return (
                    <div key={p.id} style={{ background: '#111827', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 500 }}>{p.descricao}</span>
                        <span style={{ fontSize: 12, color: '#9b6dff', fontWeight: 600 }}>{formatMoeda(p.valor_parcela)}/mês</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#5a7aa8', marginBottom: 5 }}>
                        <span>{p.parcelas_pagas}/{p.num_parcelas} pagas</span>
                        <span>{restantes} restantes</span>
                      </div>
                      <div style={{ height: 4, background: '#1a2540', borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#00e5a0' : '#9b6dff', borderRadius: 2 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: '#5a7aa8' }}>Total mensal</span>
                <span style={{ color: '#9b6dff', fontWeight: 700 }}>{formatMoeda(parcelamentosAtivos.reduce((a: number, p: any) => a + p.valor_parcela, 0))}</span>
              </div>
            </div>
          )}

          {recorrenciasAtivas.length > 0 && (
            <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>🔁 Recorrências do Mês</div>
                <a href="/recorrencias" style={{ fontSize: 12, color: '#00d4ff', textDecoration: 'none' }}>ver todas →</a>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {recorrenciasAtivas.slice(0, 5).map((r: any) => (
                  <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: '#111827', borderRadius: 9 }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{r.descricao}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8' }}>Todo dia {r.dia_vencimento}</div>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: r.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>
                      {r.natureza === 'entrada' ? '+' : '-'}{formatMoeda(r.valor)}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: '#5a7aa8' }}>Saídas fixas/mês</span>
                <span style={{ color: '#ff4060', fontWeight: 700 }}>{formatMoeda(recorrenciasAtivas.filter((r: any) => r.natureza === 'saida').reduce((a: number, r: any) => a + r.valor, 0))}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {showIA && <AssistenteIA cofres={cofres} categorias={categorias} onClose={() => setShowIA(false)} onSalvo={handleSalvo} />}
      {showOnboarding && <Onboarding onConcluir={concluirOnboarding} />}

      {/* Modal cofre */}
      {cofreDetalhes && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 600, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: (cofreDetalhes.cor || '#00d4ff') + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{cofreDetalhes.icone}</div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{cofreDetalhes.nome}</div>
                  <div style={{ fontSize: 12, color: '#5a7aa8', textTransform: 'capitalize' }}>{cofreDetalhes.tipo}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: cofreDetalhes.saldo_atual >= 0 ? (cofreDetalhes.cor || '#00d4ff') : '#ff4060' }}>{formatMoeda(cofreDetalhes.saldo_atual)}</div>
                <button onClick={() => setCofreDetalhes(null)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 22, cursor: 'pointer' }}>✕</button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, padding: '14px 24px', borderBottom: '1px solid #1a2540' }}>
              {[
                { label: 'Entradas', valor: formatMoeda(lancsCofre.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)), cor: '#00e5a0' },
                { label: 'Saídas', valor: formatMoeda(lancsCofre.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)), cor: '#ff4060' },
                { label: 'Lançamentos', valor: String(lancsCofre.length), cor: '#00d4ff' },
              ].map((k, i) => (
                <div key={i} style={{ background: '#111827', borderRadius: 10, padding: '10px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', marginBottom: 4 }}>{k.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: k.cor }}>{k.valor}</div>
                </div>
              ))}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 24px' }}>
              {loadingCofre ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#5a7aa8', fontSize: 13 }}>Carregando...</div>
              ) : lancsCofre.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#5a7aa8', fontSize: 13 }}>Nenhum lançamento encontrado</div>
              ) : lancsCofre.map((l, i) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: i < lancsCofre.length - 1 ? '1px solid #1a2540' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{(l.categoria as any)?.icone || '💸'}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)} · {LABELS_TIPO[l.tipo_movimento]}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: l.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>{l.natureza === 'entrada' ? '+' : '-'}{formatMoeda(l.valor)}</div>
                    {(l.categoria as any)?.nome && <div style={{ fontSize: 10, color: '#5a7aa8' }}>{(l.categoria as any).nome}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .grid-kpis { grid-template-columns: 1fr 1fr !important; }
          .grid-2col { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
