'use client'
import { useState, useEffect } from 'react'
import type { Cofre, Lancamento } from '@/types'
import { formatMoeda, formatDataCurta, nomeMes, LABELS_TIPO } from '@/lib/utils'
import { api } from '@/lib/api'

interface FaturaData {
  cofre_id: string
  cofre_nome: string
  cofre_cor: string
  cofre_icone: string
  limite_total: number
  dia_vencimento: number
  dia_fechamento: number
  bandeira?: string
  total_fatura: number
  limite_disponivel: number
  periodo_inicio: string
  periodo_fim: string
  mes: number
  ano: number
  lancamentos: Lancamento[]
}

interface Props { cofres: Cofre[] }

export default function FaturaClient({ cofres }: Props) {
  const hoje = new Date()
  const [mes, setMes] = useState(hoje.getMonth() + 1)
  const [ano, setAno] = useState(hoje.getFullYear())
  const [faturas, setFaturas] = useState<FaturaData[]>([])
  const [loading, setLoading] = useState(true)
  const [faturaAberta, setFaturaAberta] = useState<FaturaData | null>(null)

  const cartoes = cofres.filter(c => c.tipo === 'cartao')

  useEffect(() => { carregar() }, [mes, ano])

  async function carregar() {
    setLoading(true)
    try {
      const { faturas: data } = await api.listarFaturas({ mes, ano })
      setFaturas(data || [])
    } catch { } finally { setLoading(false) }
  }

  const meses = Array.from({ length: 12 }, (_, i) => i + 1)
  const anos = [hoje.getFullYear() - 1, hoje.getFullYear(), hoje.getFullYear() + 1]

  if (cartoes.length === 0) {
    return (
      <div style={{ padding: 32, maxWidth: 1200 }}>
        <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Fatura do Cartão</div>
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8', fontSize: 13 }}>
          Nenhum cartão de crédito cadastrado. Adicione um cofre do tipo "cartão" para ver suas faturas.
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Cartão de crédito</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Fatura</div>
        </div>
        {/* Seletor mês/ano */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 5 }}>
            {meses.map(m => (
              <button key={m} onClick={() => setMes(m)} style={{ padding: '6px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, background: mes === m ? '#00d4ff22' : 'transparent', border: `1px solid ${mes === m ? '#00d4ff60' : '#1a2540'}`, color: mes === m ? '#00d4ff' : '#5a7aa8' }}>
                {nomeMes(m).slice(0, 3)}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 5 }}>
            {anos.map(a => (
              <button key={a} onClick={() => setAno(a)} style={{ padding: '6px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, background: ano === a ? '#9b6dff22' : 'transparent', border: `1px solid ${ano === a ? '#9b6dff60' : '#1a2540'}`, color: ano === a ? '#9b6dff' : '#5a7aa8' }}>
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8' }}>Carregando faturas...</div>
      ) : faturas.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8', fontSize: 13 }}>
          Nenhuma fatura em {nomeMes(mes)} de {ano}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {faturas.map(f => {
            const pct = f.limite_total > 0 ? (f.total_fatura / f.limite_total) * 100 : 0
            const corBarra = pct > 90 ? '#ff4060' : pct > 70 ? '#ff9f43' : '#9b6dff'
            return (
              <div key={f.cofre_id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
                {/* Header cartão */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: (f.cofre_cor || '#9b6dff') + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{f.cofre_icone}</div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{f.cofre_nome}</div>
                      <div style={{ fontSize: 12, color: '#5a7aa8' }}>
                        {f.bandeira && `${f.bandeira} · `}Fecha dia {f.dia_fechamento} · Vence dia {f.dia_vencimento}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setFaturaAberta(f)} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #1a2540', background: 'transparent', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>
                    Ver detalhes →
                  </button>
                </div>

                {/* Valores */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 16 }}>
                  {[
                    { label: 'Fatura atual', valor: formatMoeda(f.total_fatura), cor: '#9b6dff' },
                    { label: 'Limite disponível', valor: formatMoeda(f.limite_disponivel), cor: f.limite_disponivel > 0 ? '#00e5a0' : '#ff4060' },
                    { label: 'Limite total', valor: formatMoeda(f.limite_total), cor: '#5a7aa8' },
                  ].map((k, i) => (
                    <div key={i} style={{ background: '#111827', borderRadius: 10, padding: '12px 16px' }}>
                      <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>{k.label}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: k.cor }}>{k.valor}</div>
                    </div>
                  ))}
                </div>

                {/* Barra de uso */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: '#5a7aa8' }}>Período: {new Date(f.periodo_inicio + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} → {new Date(f.periodo_fim + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
                    <span style={{ color: corBarra, fontWeight: 600 }}>{pct.toFixed(0)}% usado</span>
                  </div>
                  <div style={{ height: 8, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: corBarra, borderRadius: 4, transition: 'width 0.4s ease' }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal detalhes fatura */}
      {faturaAberta && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 620, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{faturaAberta.cofre_icone} {faturaAberta.cofre_nome}</div>
                <div style={{ fontSize: 12, color: '#5a7aa8' }}>{nomeMes(faturaAberta.mes)} {faturaAberta.ano} · {faturaAberta.lancamentos.length} lançamentos</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#9b6dff' }}>{formatMoeda(faturaAberta.total_fatura)}</div>
                <button onClick={() => setFaturaAberta(null)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 22, cursor: 'pointer' }}>✕</button>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 24px' }}>
              {faturaAberta.lancamentos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#5a7aa8', fontSize: 13 }}>Nenhum lançamento no período</div>
              ) : faturaAberta.lancamentos.map((l: any, i: number) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: i < faturaAberta.lancamentos.length - 1 ? '1px solid #1a2540' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{l.categoria?.icone || '💳'}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                      <div style={{ fontSize: 11, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)} · {l.categoria?.nome || '—'}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#e8f0ff' }}>{formatMoeda(l.valor)}</div>
                </div>
              ))}
            </div>
            <div style={{ padding: '14px 24px', borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#5a7aa8' }}>Total da fatura</span>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#9b6dff' }}>{formatMoeda(faturaAberta.total_fatura)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
