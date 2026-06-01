'use client'
import React, { useState, useMemo } from 'react'
import AnaliseIAModal from './AnaliseIAModal'
import ExportarPDF from './ExportarPDF'
import CompartilharExtrato from './CompartilharExtrato'
import type { Categoria, Cofre } from '@/types'
import { formatMoeda, formatMoedaCurto, nomeMes, CORES_TIPO, LABELS_TIPO } from '@/lib/utils'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
} from 'recharts'

interface LancSimples {
  id: string
  descricao: string
  valor: number
  natureza: string
  tipo_movimento: string
  data_lancamento: string
  categoria_id?: string
  categoria?: Partial<Categoria> | null
  cofre_origem?: { id: string; nome: string; tipo: string } | null
}

interface Props {
  lancamentos: LancSimples[]
  cofres: Cofre[]
  categorias: Categoria[]
}

const CORES_GRAFICOS = ['#00D4FF', '#9B6DFF', '#FF9F43', '#00E5A0', '#FFD166', '#FF4060', '#38BDF8', '#F472B6']

function parseAnoMes(data: string) {
  const [ano, mes] = data.split('-')
  return { ano: parseInt(ano), mes: parseInt(mes) }
}

// Label customizado para o PieChart — só mostra se fatia > 5%
function PieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, nome }: any) {
  if (percent < 0.05) return null
  const RADIAN = Math.PI / 180
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="#05080f" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

export default function RelatoriosClient({ lancamentos: lancamentosIniciais, cofres: cofresIniciais, categorias }: Props) {
  const [lancamentos, setLancamentos] = useState(lancamentosIniciais)
  const [cofresState, setCofresState] = useState(cofresIniciais)
  const [abaSel, setAbaSel] = useState<'fluxo' | 'categorias' | 'cofres'>('fluxo')
  const [atualizando, setAtualizando] = useState(false)
  const [showAnalise, setShowAnalise] = useState(false)

  React.useEffect(() => { atualizar() }, [])

  async function atualizar() {
    setAtualizando(true)
    try {
      const res = await fetch('/api/v1/relatorios')
      const json = await res.json()
      if (json.lancamentos) setLancamentos(json.lancamentos)
      if (json.cofres) setCofresState(json.cofres)
    } catch { }
    finally { setAtualizando(false) }
  }

  const porMes = useMemo(() => {
    const mapa: Record<string, { label: string; receitas: number; gastos: number; saldo: number }> = {}
    lancamentos.forEach(l => {
      const { ano, mes } = parseAnoMes(l.data_lancamento)
      const key = `${ano}-${String(mes).padStart(2, '0')}`
      if (!mapa[key]) mapa[key] = { label: `${nomeMes(mes).slice(0, 3)}/${String(ano).slice(2)}`, receitas: 0, gastos: 0, saldo: 0 }
      if (l.natureza === 'entrada') mapa[key].receitas += l.valor
      if (l.natureza === 'saida') mapa[key].gastos += l.valor
    })
    return Object.entries(mapa).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => ({ ...v, saldo: v.receitas - v.gastos }))
  }, [lancamentos])

  const porCategoria = useMemo(() => {
    const mapa: Record<string, { nome: string; icone: string; valor: number }> = {}
    lancamentos.filter(l => l.natureza === 'saida').forEach(l => {
      const key = l.categoria_id || 'outros'
      const cat = l.categoria as any
      if (!mapa[key]) mapa[key] = { nome: cat?.nome || 'Outros', icone: cat?.icone || '🔁', valor: 0 }
      mapa[key].valor += l.valor
    })
    return Object.values(mapa).sort((a, b) => b.valor - a.valor)
  }, [lancamentos])

  const totalGastos = lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
  const totalReceitas = lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const saldoPeriodo = totalReceitas - totalGastos

  const porTipo = useMemo(() => {
    const mapa: Record<string, number> = {}
    lancamentos.filter(l => l.natureza === 'saida').forEach(l => { mapa[l.tipo_movimento] = (mapa[l.tipo_movimento] || 0) + l.valor })
    return Object.entries(mapa).map(([tipo, valor]) => ({ tipo, valor, label: LABELS_TIPO[tipo] || tipo })).sort((a, b) => b.valor - a.valor)
  }, [lancamentos])

  const tooltipStyle = { background: '#0d1220', border: '1px solid #1a2540', borderRadius: 8, fontSize: 12 }

  const ABAS = [
    { id: 'fluxo', label: '📈 Fluxo Mensal' },
    { id: 'categorias', label: '🗂 Por Categoria' },
    { id: 'cofres', label: '🏦 Por Cofre' },
  ] as const

  const vazio = (msg: string) => (
    <div style={{ textAlign: 'center', padding: '40px 0', color: '#5a7aa8', fontSize: 13 }}>{msg}</div>
  )

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Relatórios</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Análise Financeira</div>
          <div style={{ fontSize: 13, color: '#5a7aa8', marginTop: 4 }}>Últimos 6 meses</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <ExportarPDF lancamentos={lancamentos} cofres={cofresState} mes={new Date().getMonth() + 1} ano={new Date().getFullYear()} />
          <CompartilharExtrato lancamentos={lancamentos} cofres={cofresState} mes={new Date().getMonth() + 1} ano={new Date().getFullYear()} />
          <button onClick={() => setShowAnalise(true)} style={{ padding: '10px 20px', borderRadius: 12, background: '#9b6dff22', border: '1px solid #9b6dff44', color: '#9b6dff', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            ✦ Análise IA
          </button>
          <button onClick={atualizar} disabled={atualizando} style={{ padding: '10px 20px', borderRadius: 12, background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ display: 'inline-block', animation: atualizando ? 'spin 1s linear infinite' : 'none' }}>⟳</span>
          {atualizando ? 'Atualizando...' : 'Atualizar dados'}
        </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total recebido', valor: formatMoeda(totalReceitas), cor: '#00e5a0' },
          { label: 'Total gasto', valor: formatMoeda(totalGastos), cor: '#ff4060' },
          { label: 'Saldo do período', valor: formatMoeda(saldoPeriodo), cor: saldoPeriodo >= 0 ? '#00d4ff' : '#ff4060' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {/* Abas */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {ABAS.map(a => (
          <button key={a.id} onClick={() => setAbaSel(a.id)} style={{ padding: '8px 18px', borderRadius: 20, cursor: 'pointer', background: abaSel === a.id ? '#00d4ff22' : '#0d1220', border: `1px solid ${abaSel === a.id ? '#00d4ff60' : '#1a2540'}`, color: abaSel === a.id ? '#00d4ff' : '#5a7aa8', fontSize: 13 }}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Fluxo */}
      {abaSel === 'fluxo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Receitas × Gastos por Mês</div>
            {porMes.length === 0 ? vazio('Nenhum lançamento no período') : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={porMes} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
                  <XAxis dataKey="label" tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                  <YAxis tickFormatter={formatMoedaCurto} tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatMoeda(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#00e5a0" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gastos" name="Gastos" fill="#ff4060" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Saldo Mensal</div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={porMes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
                <XAxis dataKey="label" tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                <YAxis tickFormatter={formatMoedaCurto} tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatMoeda(v)} />
                <Line type="monotone" dataKey="saldo" name="Saldo" stroke="#00d4ff" strokeWidth={2} dot={{ fill: '#00d4ff', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {porTipo.length > 0 && (
            <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Gastos por Forma de Pagamento</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {porTipo.map((t) => (
                  <div key={t.tipo}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 12 }}>
                      <span style={{ color: '#8ba4c8' }}><span style={{ color: CORES_TIPO[t.tipo] || '#64748B' }}>●</span> {t.label}</span>
                      <span style={{ fontWeight: 600 }}>{formatMoeda(t.valor)} <span style={{ color: '#5a7aa8', fontWeight: 400 }}>({totalGastos > 0 ? Math.round(t.valor / totalGastos * 100) : 0}%)</span></span>
                    </div>
                    <div style={{ height: 6, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${totalGastos > 0 ? (t.valor / totalGastos * 100) : 0}%`, background: CORES_TIPO[t.tipo] || '#64748B', borderRadius: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Categorias */}
      {abaSel === 'categorias' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 16 }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Distribuição</div>
            {porCategoria.length === 0 ? vazio('Sem gastos no período') : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={porCategoria.slice(0, 8)}
                    cx="50%" cy="50%"
                    innerRadius={60} outerRadius={110}
                    paddingAngle={2}
                    dataKey="valor"
                    nameKey="nome"
                    labelLine={false}
                    label={PieLabel}
                  >
                    {porCategoria.slice(0, 8).map((_, i) => <Cell key={i} fill={CORES_GRAFICOS[i % CORES_GRAFICOS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number, _: any, props: any) => [formatMoeda(v), props.payload?.nome]} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Ranking de Gastos</div>
            {porCategoria.length === 0 ? vazio('Sem dados') : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {porCategoria.map((c, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 13 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: CORES_GRAFICOS[i % CORES_GRAFICOS.length], flexShrink: 0, display: 'inline-block' }} />
                        <span style={{ color: '#e8f0ff' }}>{c.icone} {c.nome}</span>
                      </span>
                      <span style={{ fontWeight: 700, color: '#e8f0ff' }}>{formatMoeda(c.valor)}</span>
                    </div>
                    <div style={{ height: 6, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${totalGastos > 0 ? (c.valor / totalGastos * 100) : 0}%`, background: CORES_GRAFICOS[i % CORES_GRAFICOS.length], borderRadius: 4, transition: 'width 0.4s ease' }} />
                    </div>
                    <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 3 }}>{totalGastos > 0 ? Math.round(c.valor / totalGastos * 100) : 0}% do total</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cofres */}
      {abaSel === 'cofres' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {cofresState.map((c) => (
              <div key={c.id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: (c.cor || '#00d4ff') + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{c.icone}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{c.nome}</div>
                    <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'capitalize' }}>{c.tipo}</div>
                  </div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: c.saldo_atual >= 0 ? (c.cor || '#00d4ff') : '#ff4060' }}>{formatMoeda(c.saldo_atual)}</div>
              </div>
            ))}
          </div>

          {cofresState.filter(c => c.saldo_atual > 0).length > 0 && (
            <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Distribuição do Patrimônio</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
                <ResponsiveContainer width={260} height={260}>
                  <PieChart>
                    <Pie
                      data={cofresState.filter(c => c.saldo_atual > 0)}
                      dataKey="saldo_atual"
                      nameKey="nome"
                      cx="50%" cy="50%"
                      innerRadius={65} outerRadius={120}
                      paddingAngle={3}
                      labelLine={false}
                      label={PieLabel}
                    >
                      {cofresState.filter(c => c.saldo_atual > 0).map((c, i) => (
                        <Cell key={i} fill={c.cor || CORES_GRAFICOS[i % CORES_GRAFICOS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatMoeda(v)} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Legenda lateral */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {cofresState.filter(c => c.saldo_atual > 0).map((c, i) => {
                    const total = cofresState.filter(x => x.saldo_atual > 0).reduce((a, x) => a + x.saldo_atual, 0)
                    const pct = total > 0 ? Math.round(c.saldo_atual / total * 100) : 0
                    return (
                      <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 12, height: 12, borderRadius: 3, background: c.cor || CORES_GRAFICOS[i % CORES_GRAFICOS.length], flexShrink: 0 }} />
                          <span style={{ fontSize: 13, color: '#e8f0ff' }}>{c.icone} {c.nome}</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: c.cor || CORES_GRAFICOS[i % CORES_GRAFICOS.length] }}>{formatMoeda(c.saldo_atual)}</div>
                          <div style={{ fontSize: 11, color: '#5a7aa8' }}>{pct}%</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showAnalise && (
        <AnaliseIAModal
          mes={new Date().getMonth() + 1}
          ano={new Date().getFullYear()}
          lancamentos={lancamentos}
          categorias={categorias}
          cofres={cofresState}
          onClose={() => setShowAnalise(false)}
        />
      )}
    </div>
  )
}
