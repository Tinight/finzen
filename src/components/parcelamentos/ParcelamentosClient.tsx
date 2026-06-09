'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import { useState } from 'react'
import type { Parcelamento, Cofre, Categoria } from '@/types'
import { formatMoeda, formatDataCurta, nomeMes } from '@/lib/utils'
import { api } from '@/lib/api'

interface Props {
  parcelamentosIniciais: Parcelamento[]
  cofres: Cofre[]
  categorias: Categoria[]
}

const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }

export default function ParcelamentosClient({ parcelamentosIniciais, cofres, categorias }: Props) {
  const [parcelamentos, setParcelamentos] = useState(parcelamentosIniciais)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  const [descricao, setDescricao] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [numParcelas, setNumParcelas] = useState('12')
  const [dataPrimeira, setDataPrimeira] = useState(new Date().toISOString().split('T')[0])
  const [cofreId, setCofreId] = useState('')
  const [catId, setCatId] = useState('')

  const valorParcela = valorTotal && numParcelas ? (Number(valorTotal) / Number(numParcelas)).toFixed(2) : '0'

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    try {
      const { parcelamento } = await api.criarParcelamento({
        descricao, valor_total: Number(valorTotal), num_parcelas: Number(numParcelas),
        data_primeira: dataPrimeira, cofre_id: cofreId, categoria_id: catId || null,
      })
      setParcelamentos(prev => [parcelamento, ...prev])
      setShowForm(false)
      setDescricao(''); setValorTotal(''); setNumParcelas('12'); setCofreId(''); setCatId('')
    } catch (err: any) {
      setErro(err.message)
    } finally { setLoading(false) }
  }

  async function excluir(id: string) {
    setLoading(true)
    try {
      await api.excluirParcelamento(id)
      setParcelamentos(prev => prev.filter(p => p.id !== id))
      setExcluindo(null)
    } catch (err: any) {
      alert('Erro: ' + err.message)
    } finally { setLoading(false) }
  }

  const totalDevendo = parcelamentos.reduce((a, p) => a + (p.valor_parcela * (p.num_parcelas - p.parcelas_pagas)), 0)

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Compras</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Parcelamentos</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          + Novo parcelamento
        </button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }} className='grid-3col'>
        {[
          { label: 'Parcelamentos ativos', valor: String(parcelamentos.length), cor: '#00d4ff' },
          { label: 'Total em aberto', valor: formatMoeda(totalDevendo), cor: '#ff9f43' },
          { label: 'Parcelas este mês', valor: formatMoeda(parcelamentos.reduce((a, p) => a + (p.parcelas_pagas < p.num_parcelas ? p.valor_parcela : 0), 0)), cor: '#ff4060' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {/* Lista */}
      {parcelamentos.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8', fontSize: 13 }}>
          Nenhum parcelamento ativo. Cadastre uma compra parcelada para acompanhar as parcelas automaticamente.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {parcelamentos.map(p => {
            const progresso = p.num_parcelas > 0 ? (p.parcelas_pagas / p.num_parcelas) * 100 : 0
            const restante = p.num_parcelas - p.parcelas_pagas
            const cofre = cofres.find(c => c.id === p.cofre_id)
            return (
              <div key={p.id} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: '20px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: '#9b6dff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                      {(p.categoria as any)?.icone || '💳'}
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{p.descricao}</div>
                      <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>
                        {cofre?.icone} {cofre?.nome} · {(p.categoria as any)?.nome || 'Sem categoria'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#ff9f43' }}>{formatMoeda(p.valor_parcela)}<span style={{ fontSize: 12, color: '#5a7aa8', fontWeight: 400 }}>/mês</span></div>
                      <div style={{ fontSize: 11, color: '#5a7aa8' }}>{formatMoeda(p.valor_total)} total</div>
                    </div>
                    <button onClick={() => setExcluindo(p.id)} style={{ width: 30, height: 30, borderRadius: 8, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🗑</button>
                  </div>
                </div>

                {/* Progresso */}
                <div style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: '#5a7aa8' }}>{p.parcelas_pagas} de {p.num_parcelas} parcelas pagas</span>
                    <span style={{ color: '#9b6dff', fontWeight: 600 }}>{restante} restantes · {formatMoeda(restante * p.valor_parcela)}</span>
                  </div>
                  <div style={{ height: 6, background: '#1a2540', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progresso}%`, background: progresso === 100 ? '#00e5a0' : '#9b6dff', borderRadius: 4, transition: 'width 0.4s ease' }} />
                  </div>
                </div>

                <div style={{ fontSize: 11, color: '#5a7aa8' }}>
                  Primeira parcela: {formatDataCurta(p.data_primeira)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal novo */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 480, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Novo Parcelamento</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={criar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label style={L}>Descrição</label><input value={descricao} onChange={e => setDescricao(e.target.value)} required placeholder="Ex: iPhone 15" style={S} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Valor total (R$)</label><CurrencyInput value={valorTotal} onChange={(v) => setValorTotal(v)} placeholder="1.200,00" style={S} /></div>
                <div><label style={L}>Nº de parcelas</label><input value={numParcelas} onChange={e => setNumParcelas(e.target.value)} type="number" min="2" max="60" required style={S} /></div>
              </div>
              {valorTotal && numParcelas && (
                <div style={{ background: '#00d4ff10', border: '1px solid #00d4ff30', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#00d4ff' }}>
                  💳 {numParcelas}× de <strong>{formatMoeda(Number(valorParcela))}</strong>
                </div>
              )}
              <div><label style={L}>Data da 1ª parcela</label><input value={dataPrimeira} onChange={e => setDataPrimeira(e.target.value)} type="date" required style={S} /></div>
              <div>
                <label style={L}>Cartão / Cofre</label>
                <select value={cofreId} onChange={e => setCofreId(e.target.value)} required style={{ ...S, appearance: 'none' }}>
                  <option value="">— selecione —</option>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              <div>
                <label style={L}>Categoria</label>
                <select value={catId} onChange={e => setCatId(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  <option value="">— sem categoria —</option>
                  {categorias.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              {erro && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erro}</div>}
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#9b6dff', color: loading ? '#5a7aa8' : '#fff', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Criando...' : 'Criar parcelamento + lançamentos'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal excluir */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 360, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗑️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Cancelar parcelamento?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>As parcelas futuras ainda não pagas serão removidas dos lançamentos.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setExcluindo(null)} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>Manter</button>
              <button onClick={() => excluir(excluindo)} disabled={loading} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{loading ? 'Removendo...' : 'Cancelar parcelas'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
