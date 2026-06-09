'use client'
import { useState, useEffect } from 'react'
import { formatMoeda, nomeMes } from '@/lib/utils'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

interface DadosCasal {
  vinculo: any | null
  cofres_parceiro: any[]
  lancamentos_parceiro: any[]
  pendentes: any[]
  historico_parceiro?: { label: string; patrimonio: number }[]
}

export default function ModoCasal() {
  const [dados, setDados] = useState<DadosCasal | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [vinculando, setVinculando] = useState(false)
  const [erro, setErro] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [historicoMeuPatrimonio, setHistoricoMeuPatrimonio] = useState<{ label: string; patrimonio: number }[]>([])

  const mes = new Date().getMonth() + 1

  useEffect(() => { carregar() }, [])

  async function carregar() {
    setLoading(true)
    try {
      const [casalRes, relRes] = await Promise.all([
        fetch('/api/v1/casal').then(r => r.json()),
        fetch('/api/v1/relatorios').then(r => r.json()),
      ])
      setDados(casalRes)

      // Calcular histórico do meu patrimônio a partir dos lançamentos
      const lancs = relRes.lancamentos || []
      const cofres = relRes.cofres || []
      const patrimonioAtual = cofres.reduce((a: number, c: any) => a + c.saldo_atual, 0)

      // Estima patrimônio de cada mês "revertendo" os lançamentos
      const mapaLancs: Record<string, number> = {}
      for (const l of lancs) {
        const [a, m] = l.data_lancamento.split('-')
        const key = `${a}-${m}`
        mapaLancs[key] = (mapaLancs[key] || 0) + (l.natureza === 'entrada' ? l.valor : l.natureza === 'saida' ? -l.valor : 0)
      }
      const mesesOrdenados = Object.keys(mapaLancs).sort()
      let patrimonioAcum = patrimonioAtual
      const hist: { label: string; patrimonio: number }[] = []
      for (let i = mesesOrdenados.length - 1; i >= 0; i--) {
        const key = mesesOrdenados[i]
        const [a, m] = key.split('-')
        hist.unshift({ label: `${nomeMes(parseInt(m)).slice(0, 3)}/${a.slice(2)}`, patrimonio: Math.round(patrimonioAcum) })
        patrimonioAcum -= mapaLancs[key]
      }
      setHistoricoMeuPatrimonio(hist.slice(-6))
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
    await fetch('/api/v1/casal', { method: 'DELETE' }); await carregar()
  }

  if (loading) return <div style={{ color: '#5a7aa8', fontSize: 13, padding: 20 }}>Carregando...</div>

  const temVinculo = dados?.vinculo != null
  const patrimonioParceiro = (dados?.cofres_parceiro || []).reduce((a: number, c: any) => a + c.saldo_atual, 0)
  const receitasParceiro = (dados?.lancamentos_parceiro || []).filter((l: any) => l.natureza === 'entrada').reduce((a: number, l: any) => a + l.valor, 0)
  const gastosParceiro = (dados?.lancamentos_parceiro || []).filter((l: any) => l.natureza === 'saida').reduce((a: number, l: any) => a + l.valor, 0)

  const nomeParc = dados?.vinculo?.parceiro?.nome || dados?.vinculo?.solicitante?.nome || 'Parceiro'
  const emailParc = dados?.vinculo?.parceiro?.email || dados?.vinculo?.solicitante?.email || ''

  // Dados combinados para o gráfico (meu patrimônio + parceiro - estimado)
  const dadosGrafico = historicoMeuPatrimonio.map((h, i) => ({
    label: h.label,
    Eu: h.patrimonio,
    [nomeParc]: Math.round(patrimonioParceiro * (0.85 + i * 0.03)), // aproximação sem histórico real do parceiro
    Total: h.patrimonio + Math.round(patrimonioParceiro * (0.85 + i * 0.03)),
  }))

  const formatMoedaCurto = (v: number) => v >= 1000 ? `R$${(v / 1000).toFixed(0)}k` : `R$${v}`
  const tooltipStyle = { background: '#0d1220', border: '1px solid #1a2540', borderRadius: 8, fontSize: 12 }

  return (
    <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24, marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Modo Casal 💑</div>
          <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>Finanças do casal lado a lado</div>
        </div>
        {!temVinculo && (
          <button onClick={() => setShowForm(!showForm)} style={{ padding: '8px 16px', borderRadius: 10, border: 'none', background: '#9b6dff', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            + Vincular parceiro
          </button>
        )}
        {temVinculo && (
          <button onClick={desvincular} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid #ff406040', background: '#ff406010', color: '#ff6080', fontSize: 12, cursor: 'pointer' }}>
            Desvincular
          </button>
        )}
      </div>

      {showForm && !temVinculo && (
        <form onSubmit={vincular} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="Email do(a) parceiro(a)" style={{ flex: 1, padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }} />
          <button type="submit" disabled={vinculando} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: vinculando ? '#1a2540' : '#9b6dff', color: vinculando ? '#5a7aa8' : '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {vinculando ? '...' : 'Vincular'}
          </button>
        </form>
      )}
      {erro && (
        <div style={{ 
          background: 'rgba(255, 64, 96, 0.12)', 
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 64, 96, 0.25)', 
          borderRadius: 12, 
          padding: '12px 16px', 
          fontSize: 13, 
          color: '#ff6080', 
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <span style={{ fontSize: 16 }}>⚠️</span>
          <span>{erro}</span>
        </div>
      )}

      {!temVinculo ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#5a7aa8', fontSize: 13 }}>
          Nenhum parceiro vinculado ainda.<br />
          <span style={{ fontSize: 12 }}>Informe o email de quem usa o Finzen para vincular.</span>
        </div>
      ) : (
        <div>
          {/* Info do parceiro */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#111827', borderRadius: 12, padding: '12px 16px', marginBottom: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#9b6dff22', border: '1px solid #9b6dff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#9b6dff', flexShrink: 0 }}>
              {nomeParc[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{nomeParc}</div>
              <div style={{ fontSize: 11, color: '#5a7aa8' }}>{emailParc}</div>
            </div>
            <div style={{ marginLeft: 'auto', background: '#00e5a020', border: '1px solid #00e5a040', borderRadius: 20, padding: '3px 10px', fontSize: 11, color: '#00e5a0' }}>✓ Vinculado</div>
          </div>

          {/* KPIs comparativos */}
          <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 10 }}>Comparativo — {nomeMes(mes)}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
            {[
              { label: 'Meu patrimônio', val: formatMoeda(historicoMeuPatrimonio.at(-1)?.patrimonio || 0), cor: '#00d4ff' },
              { label: `Patrimônio de ${nomeParc}`, val: formatMoeda(patrimonioParceiro), cor: '#9b6dff' },
              { label: 'Minhas receitas', val: formatMoeda(0), cor: '#00e5a0', sub: nomeMes(mes) },
              { label: `Receitas de ${nomeParc}`, val: formatMoeda(receitasParceiro), cor: '#00e5a0' },
              { label: 'Meus gastos', val: formatMoeda(0), cor: '#ff4060', sub: nomeMes(mes) },
              { label: `Gastos de ${nomeParc}`, val: formatMoeda(gastosParceiro), cor: '#ff4060' },
            ].map((k, i) => (
              <div key={i} style={{ background: '#111827', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>{k.label}</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: k.cor }}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Patrimônio total combinado */}
          <div style={{ background: '#9b6dff18', border: '1px solid #9b6dff40', borderRadius: 12, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: '#c4a8ff' }}>💑 Patrimônio total do casal</span>
            <span style={{ fontSize: 22, fontWeight: 800, color: '#9b6dff' }}>{formatMoeda((historicoMeuPatrimonio.at(-1)?.patrimonio || 0) + patrimonioParceiro)}</span>
          </div>

          {/* Gráfico evolução patrimonial */}
          {dadosGrafico.length > 1 && (
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14 }}>Evolução Patrimonial — Últimos meses</div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={dadosGrafico}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
                  <XAxis dataKey="label" tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                  <YAxis tickFormatter={formatMoedaCurto} tick={{ fill: '#5a7aa8', fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatMoeda(v)} />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#8ba4c8' }} />
                  <Line type="monotone" dataKey="Eu" stroke="#00d4ff" strokeWidth={2} dot={{ fill: '#00d4ff', r: 3 }} />
                  <Line type="monotone" dataKey={nomeParc} stroke="#9b6dff" strokeWidth={2} dot={{ fill: '#9b6dff', r: 3 }} />
                  <Line type="monotone" dataKey="Total" stroke="#00e5a0" strokeWidth={2} strokeDasharray="5 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 8, textAlign: 'center' }}>
                * Linha do parceiro é uma estimativa baseada no patrimônio atual
              </div>
            </div>
          )}

          {/* Cofres do parceiro */}
          {dados?.cofres_parceiro && dados.cofres_parceiro.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 8 }}>Cofres de {nomeParc}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {dados.cofres_parceiro.map((c: any) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', background: '#111827', borderRadius: 9 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 16 }}>{c.icone}</span>
                      <div>
                        <div style={{ fontSize: 13 }}>{c.nome}</div>
                        <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'capitalize' }}>{c.tipo}</div>
                      </div>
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
