'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import { useState } from 'react'
import type { Recorrencia, Cofre, Categoria, TipoMovimento, NaturezaLancamento } from '@/types'
import { formatMoeda, LABELS_TIPO, CORES_TIPO } from '@/lib/utils'
import { api } from '@/lib/api'

interface Props {
  recorrenciasIniciais: Recorrencia[]
  cofres: Cofre[]
  categorias: Categoria[]
}

const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }

export default function RecorrenciasClient({ recorrenciasIniciais, cofres, categorias }: Props) {
  const [recorrencias, setRecorrencias] = useState(recorrenciasIniciais)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [executando, setExecutando] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [tipo, setTipo] = useState<TipoMovimento>('debito')
  const [natureza, setNatureza] = useState<NaturezaLancamento>('saida')
  const [cofreOrigem, setCofreOrigem] = useState('')
  const [cofreDestino, setCofreDestino] = useState('')
  const [catId, setCatId] = useState('')
  const [diaVenc, setDiaVenc] = useState('5')

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    try {
      const { recorrencia } = await api.criarRecorrencia({
        descricao, valor: Number(valor), tipo_movimento: tipo, natureza,
        cofre_origem_id: cofreOrigem || null, cofre_destino_id: cofreDestino || null,
        categoria_id: catId || null, dia_vencimento: Number(diaVenc),
      })
      setRecorrencias(prev => [...prev, recorrencia])
      setShowForm(false)
      setDescricao(''); setValor(''); setCofreOrigem(''); setCofreDestino(''); setCatId('')
    } catch (err: any) {
      setErro(err.message)
    } finally { setLoading(false) }
  }

  async function executar(id: string) {
    setExecutando(id)
    try {
      await api.executarRecorrencia(id)
      // Atualiza a próxima data na lista
      const { recorrencias: novas } = await api.listarRecorrencias()
      setRecorrencias(novas)
      alert('Lançamento criado com sucesso! ✅')
    } catch (err: any) {
      alert('Erro: ' + err.message)
    } finally { setExecutando(null) }
  }

  async function toggleAtivo(rec: Recorrencia) {
    try {
      const { recorrencia } = await api.editarRecorrencia({ id: rec.id, ativo: !rec.ativo })
      setRecorrencias(prev => prev.map(r => r.id === rec.id ? recorrencia : r))
    } catch (err: any) {
      alert('Erro: ' + err.message)
    }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta recorrência?')) return
    try {
      await api.excluirRecorrencia(id)
      setRecorrencias(prev => prev.filter(r => r.id !== id))
    } catch (err: any) {
      alert('Erro: ' + err.message)
    }
  }

  const ativas = recorrencias.filter(r => r.ativo)
  const totalMensal = ativas.filter(r => r.natureza === 'saida').reduce((a, r) => a + r.valor, 0)
  const totalReceitas = ativas.filter(r => r.natureza === 'entrada').reduce((a, r) => a + r.valor, 0)

  function proximaDataLabel(data: string) {
    const d = new Date(data + 'T00:00:00')
    const hoje = new Date()
    const diff = Math.ceil((d.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
    if (diff < 0) return { label: 'Vencido', cor: '#ff4060' }
    if (diff === 0) return { label: 'Hoje', cor: '#ff9f43' }
    if (diff <= 5) return { label: `Em ${diff} dias`, cor: '#ff9f43' }
    return { label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }), cor: '#5a7aa8' }
  }

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Automações</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Recorrências</div>
          <div style={{ fontSize: 13, color: '#5a7aa8', marginTop: 4 }}>Lançamentos fixos mensais</div>
        </div>
        <button onClick={() => setShowForm(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          + Nova recorrência
        </button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }} className='grid-3col'>
        {[
          { label: 'Saídas fixas/mês', valor: formatMoeda(totalMensal), cor: '#ff4060' },
          { label: 'Entradas fixas/mês', valor: formatMoeda(totalReceitas), cor: '#00e5a0' },
          { label: 'Saldo fixo mensal', valor: formatMoeda(totalReceitas - totalMensal), cor: totalReceitas - totalMensal >= 0 ? '#00d4ff' : '#ff4060' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '18px 20px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {/* Lista */}
      {recorrencias.length === 0 ? (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8', fontSize: 13 }}>
          Nenhuma recorrência cadastrada. Adicione seus gastos fixos mensais (aluguel, streaming, academia, salário...).
        </div>
      ) : (
        <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, overflow: 'hidden' }}>
          {recorrencias.map((r, i) => {
            const prox = proximaDataLabel(r.proxima_data)
            const cofre = cofres.find(c => c.id === r.cofre_origem_id || c.id === r.cofre_destino_id)
            return (
              <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.2fr 1fr 1fr 100px', padding: '14px 20px', alignItems: 'center', borderBottom: i < recorrencias.length - 1 ? '1px solid #1a2540' : 'none', opacity: r.ativo ? 1 : 0.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: r.natureza === 'entrada' ? '#00e5a020' : '#ff406020', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                    {(r.categoria as any)?.icone || (r.natureza === 'entrada' ? '💰' : '💸')}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{r.descricao}</div>
                    <div style={{ fontSize: 11, color: '#5a7aa8' }}>Todo dia {r.dia_vencimento} · {cofre?.nome || '—'}</div>
                  </div>
                </div>
                <div><span style={{ background: (CORES_TIPO[r.tipo_movimento] || '#64748B') + '22', color: CORES_TIPO[r.tipo_movimento] || '#64748B', padding: '3px 10px', borderRadius: 20, fontSize: 11 }}>{LABELS_TIPO[r.tipo_movimento]}</span></div>
                <div style={{ fontSize: 14, fontWeight: 700, color: r.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>
                  {r.natureza === 'entrada' ? '+' : '-'}{formatMoeda(r.valor)}
                </div>
                <div style={{ fontSize: 12, color: prox.cor, fontWeight: 500 }}>{prox.label}</div>
                <div>
                  <button onClick={() => toggleAtivo(r)} style={{ padding: '4px 10px', borderRadius: 20, border: `1px solid ${r.ativo ? '#00e5a040' : '#1a2540'}`, background: r.ativo ? '#00e5a015' : 'transparent', color: r.ativo ? '#00e5a0' : '#5a7aa8', fontSize: 11, cursor: 'pointer' }}>
                    {r.ativo ? '● Ativa' : '○ Pausada'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
                  <button onClick={() => executar(r.id)} disabled={executando === r.id || !r.ativo} title="Lançar agora"
                    style={{ width: 28, height: 28, borderRadius: 7, background: '#00d4ff18', border: '1px solid #00d4ff30', color: '#00d4ff', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {executando === r.id ? '⟳' : '▶'}
                  </button>
                  <button onClick={() => excluir(r.id)} style={{ width: 28, height: 28, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🗑</button>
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
              <div style={{ fontSize: 16, fontWeight: 700 }}>Nova Recorrência</div>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={criar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label style={L}>Descrição</label><input value={descricao} onChange={e => setDescricao(e.target.value)} required placeholder="Ex: Netflix, Aluguel, Salário..." style={S} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Valor (R$)</label><CurrencyInput value={valor} onChange={(v) => setValor(v)} style={S} /></div>
                <div><label style={L}>Dia do mês</label><input value={diaVenc} onChange={e => setDiaVenc(e.target.value)} type="number" min="1" max="31" required style={S} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={L}>Natureza</label>
                  <select value={natureza} onChange={e => setNatureza(e.target.value as NaturezaLancamento)} style={{ ...S, appearance: 'none' }}>
                    <option value="saida">Saída</option>
                    <option value="entrada">Entrada</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
                <div>
                  <label style={L}>Tipo</label>
                  <select value={tipo} onChange={e => setTipo(e.target.value as TipoMovimento)} style={{ ...S, appearance: 'none' }}>
                    <option value="debito">Débito</option>
                    <option value="pix">PIX</option>
                    <option value="credito">Crédito</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="receita">Receita</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={L}>Cofre {natureza === 'entrada' ? 'destino' : 'origem'}</label>
                <select value={natureza === 'entrada' ? cofreDestino : cofreOrigem} onChange={e => natureza === 'entrada' ? setCofreDestino(e.target.value) : setCofreOrigem(e.target.value)} style={{ ...S, appearance: 'none' }}>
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
              <button type="submit" disabled={loading} style={{ padding: 13, borderRadius: 12, border: 'none', background: loading ? '#1a2540' : '#00d4ff', color: loading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loading ? 'Criando...' : 'Criar recorrência'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
