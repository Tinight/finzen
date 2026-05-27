'use client'
import React, { useState, useMemo } from 'react'
import type { Lancamento, Cofre, Categoria, TipoMovimento, NaturezaLancamento } from '@/types'
import { formatMoeda, formatDataCurta, CORES_TIPO, LABELS_TIPO, nomeMes } from '@/lib/utils'
import { api } from '@/lib/api'
import AssistenteIA from '@/components/ia/AssistenteIA'

interface Props {
  lancamentosIniciais: Lancamento[]
  cofres: Cofre[]
  categorias: Categoria[]
}

const MESES = Array.from({ length: 12 }, (_, i) => ({ num: i + 1, label: nomeMes(i + 1) }))
const TIPOS_FILTRO = [
  { id: 'todos', label: 'Todos' },
  { id: 'pix', label: 'PIX' },
  { id: 'debito', label: 'Débito' },
  { id: 'credito', label: 'Crédito' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'receita', label: 'Receitas' },
  { id: 'investimento', label: 'Investimentos' },
]

export default function LancamentosClient({ lancamentosIniciais, cofres, categorias }: Props) {
  const hoje = new Date()
  const [lancamentos, setLancamentos] = useState(lancamentosIniciais)
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroMes, setFiltroMes] = useState(hoje.getMonth() + 1)
  const [filtroAno, setFiltroAno] = useState(hoje.getFullYear())
  const [showIA, setShowIA] = useState(false)
  const [editando, setEditando] = useState<Lancamento | null>(null)
  const [excluindo, setExcluindo] = useState<string | null>(null)
  const [loadingAcao, setLoadingAcao] = useState(false)
  const [carregando, setCarregando] = useState(false)

  // Form edição
  const [eDescricao, setEDescricao] = useState('')
  const [eValor, setEValor] = useState('')
  const [eTipo, setETipo] = useState<TipoMovimento>('debito')
  const [eNatureza, setENatureza] = useState<NaturezaLancamento>('saida')
  const [eCofreOrigem, setECofreOrigem] = useState('')
  const [eCofreDestino, setECofreDestino] = useState('')
  const [eCatId, setECatId] = useState('')
  const [eData, setEData] = useState('')
  const [eObs, setEObs] = useState('')
  const [erroEdit, setErroEdit] = useState('')

  async function carregarMes(mes: number, ano: number) {
    setCarregando(true)
    setFiltroMes(mes)
    setFiltroAno(ano)
    try {
      const { lancamentos: novos } = await api.listarLancamentos({ mes, ano, limit: 200 })
      setLancamentos(novos || [])
    } catch { }
    finally { setCarregando(false) }
  }

  const filtrados = useMemo(() => {
    let lista = lancamentos
    if (filtroTipo !== 'todos') lista = lista.filter(l => l.tipo_movimento === filtroTipo)
    return lista
  }, [lancamentos, filtroTipo])

  const totalEntrada = useMemo(() => filtrados.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0), [filtrados])
  const totalSaida = useMemo(() => filtrados.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0), [filtrados])

  function abrirEditar(l: Lancamento) {
    setEditando(l)
    setEDescricao(l.descricao)
    setEValor(String(l.valor))
    setETipo(l.tipo_movimento)
    setENatureza(l.natureza)
    setECofreOrigem(l.cofre_origem_id || '')
    setECofreDestino(l.cofre_destino_id || '')
    setECatId(l.categoria_id || '')
    setEData(l.data_lancamento)
    setEObs(l.observacao || '')
    setErroEdit('')
  }

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault()
    if (!editando) return
    setLoadingAcao(true); setErroEdit('')
    try {
      const { lancamento } = await api.editarLancamento({
        id: editando.id,
        descricao: eDescricao,
        valor: parseFloat(eValor),
        tipo_movimento: eTipo,
        natureza: eNatureza,
        cofre_origem_id: eCofreOrigem || null,
        cofre_destino_id: eCofreDestino || null,
        categoria_id: eCatId || null,
        data_lancamento: eData,
        observacao: eObs || null,
      })
      setLancamentos(prev => prev.map(l => l.id === lancamento.id ? { ...l, ...lancamento } : l))
      setEditando(null)
    } catch (err: any) {
      setErroEdit(err.message)
    } finally {
      setLoadingAcao(false)
    }
  }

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

  // Importar CSV
  async function importarCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const texto = await file.text()
    const linhas = texto.split('\n').filter(l => l.trim())
    const header = linhas[0].toLowerCase()
    
    // Formato esperado: data,descricao,valor,tipo,natureza,cofre
    if (!header.includes('descricao') && !header.includes('valor')) {
      alert('Formato inválido. O CSV precisa ter colunas: data, descricao, valor, tipo, natureza, cofre')
      return
    }

    const cols = linhas[0].split(',').map(c => c.trim().toLowerCase())
    const iData = cols.indexOf('data')
    const iDesc = cols.indexOf('descricao')
    const iValor = cols.indexOf('valor')
    const iTipo = cols.indexOf('tipo')
    const iNat = cols.indexOf('natureza')
    const iCofre = cols.indexOf('cofre')

    let importados = 0
    for (let i = 1; i < linhas.length; i++) {
      const c = linhas[i].split(',').map(s => s.trim().replace(/"/g, ''))
      if (!c[iDesc] || !c[iValor]) continue
      const cofre = cofres.find(x => x.nome.toLowerCase().includes((c[iCofre] || '').toLowerCase()))
      try {
        const natureza: NaturezaLancamento = (c[iNat] as NaturezaLancamento) || 'saida'
        const { lancamento } = await api.criarLancamento({
          descricao: c[iDesc],
          valor: parseFloat(c[iValor].replace(',', '.')),
          tipo_movimento: (c[iTipo] as TipoMovimento) || 'debito',
          natureza,
          cofre_origem_id: natureza === 'saida' ? (cofre?.id || null) : null,
          cofre_destino_id: natureza === 'entrada' ? (cofre?.id || null) : null,
          data_lancamento: c[iData] || new Date().toISOString().split('T')[0],
          origem_registro: 'csv',
        })
        setLancamentos(prev => [lancamento, ...prev])
        importados++
      } catch { }
    }
    alert(`${importados} lançamento(s) importado(s) com sucesso!`)
    e.target.value = ''
  }

  const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
  const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }
  const anos = [hoje.getFullYear() - 1, hoje.getFullYear(), hoje.getFullYear() + 1]

  return (
    <div style={{ padding: 32, maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Lançamentos</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Rastreamento Completo</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <label style={{ padding: '10px 16px', borderRadius: 12, border: '1px solid #1a2540', background: '#0d1220', color: '#8ba4c8', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            📂 Importar CSV
            <input type="file" accept=".csv" onChange={importarCSV} style={{ display: 'none' }} />
          </label>
          <button onClick={() => setShowIA(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo lançamento</button>
        </div>
      </div>

      {/* Seletor de mês */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1 }}>Período:</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flex: 1 }}>
            {MESES.map(m => (
              <button key={m.num} onClick={() => carregarMes(m.num, filtroAno)}
                style={{ padding: '5px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, background: filtroMes === m.num ? '#00d4ff22' : 'transparent', border: `1px solid ${filtroMes === m.num ? '#00d4ff60' : '#1a2540'}`, color: filtroMes === m.num ? '#00d4ff' : '#5a7aa8' }}>
                {m.label.slice(0, 3)}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {anos.map(a => (
              <button key={a} onClick={() => carregarMes(filtroMes, a)}
                style={{ padding: '5px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, background: filtroAno === a ? '#9b6dff22' : 'transparent', border: `1px solid ${filtroAno === a ? '#9b6dff60' : '#1a2540'}`, color: filtroAno === a ? '#9b6dff' : '#5a7aa8' }}>
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { label: `Entradas — ${nomeMes(filtroMes)}`, valor: formatMoeda(totalEntrada), cor: '#00e5a0' },
          { label: `Saídas — ${nomeMes(filtroMes)}`, valor: formatMoeda(totalSaida), cor: '#ff4060' },
          { label: 'Saldo do período', valor: formatMoeda(totalEntrada - totalSaida), cor: totalEntrada - totalSaida >= 0 ? '#00d4ff' : '#ff4060' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '16px 18px' }}>
            <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {/* Filtros por tipo */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {TIPOS_FILTRO.map(f => (
          <button key={f.id} onClick={() => setFiltroTipo(f.id)} style={{ padding: '7px 16px', borderRadius: 20, cursor: 'pointer', background: filtroTipo === f.id ? '#00d4ff22' : '#0d1220', border: `1px solid ${filtroTipo === f.id ? '#00d4ff60' : '#1a2540'}`, color: filtroTipo === f.id ? '#00d4ff' : '#5a7aa8', fontSize: 12 }}>{f.label}</button>
        ))}
      </div>

      {/* Tabela */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '12px 20px', background: '#111827', borderBottom: '1px solid #1a2540' }}>
          {['Descrição', 'Tipo', 'Origem / Destino', 'Categoria', 'Valor', ''].map((h, i) => (
            <div key={i} style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1, textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>

        {carregando ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8', fontSize: 13 }}>Carregando...</div>
        ) : filtrados.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8', fontSize: 13 }}>
            Nenhum lançamento em {nomeMes(filtroMes)} de {filtroAno}
          </div>
        ) : filtrados.map((l, i) => (
          <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '13px 20px', alignItems: 'center', borderBottom: i < filtrados.length - 1 ? '1px solid #1a2540' : 'none', background: i % 2 === 0 ? 'transparent' : '#ffffff03' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{(l.categoria as any)?.icone || '💸'}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                <div style={{ fontSize: 10, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)}</div>
              </div>
            </div>
            <div><span style={{ background: (CORES_TIPO[l.tipo_movimento] || '#64748B') + '22', color: CORES_TIPO[l.tipo_movimento] || '#64748B', padding: '3px 10px', borderRadius: 20, fontSize: 11 }}>{LABELS_TIPO[l.tipo_movimento]}</span></div>
            <div style={{ fontSize: 12, color: '#8ba4c8' }}>
              {(l.cofre_origem as any)?.nome || ''}{l.cofre_destino ? ` → ${(l.cofre_destino as any)?.nome}` : ''}
            </div>
            <div style={{ fontSize: 12, color: '#8ba4c8' }}>{(l.categoria as any)?.icone} {(l.categoria as any)?.nome || '—'}</div>
            <div style={{ fontSize: 13, fontWeight: 600, textAlign: 'right', color: l.natureza === 'entrada' ? '#00e5a0' : '#e8f0ff' }}>{l.natureza === 'entrada' ? '+' : ''}{formatMoeda(l.valor)}</div>
            <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
              <button onClick={() => abrirEditar(l)} style={{ width: 28, height: 28, borderRadius: 7, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Editar">✏️</button>
              <button onClick={() => setExcluindo(l.id)} style={{ width: 28, height: 28, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Excluir">🗑</button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Editar */}
      {editando && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 500, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Editar Lançamento</div>
              <button onClick={() => setEditando(null)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={salvarEdicao} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div><label style={L}>Descrição</label><input value={eDescricao} onChange={e => setEDescricao(e.target.value)} required style={S} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div><label style={L}>Valor</label><input value={eValor} onChange={e => setEValor(e.target.value)} type="number" step="0.01" required style={S} /></div>
                <div><label style={L}>Data</label><input value={eData} onChange={e => setEData(e.target.value)} type="date" required style={S} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={L}>Natureza</label>
                  <select value={eNatureza} onChange={e => setENatureza(e.target.value as NaturezaLancamento)} style={{ ...S, appearance: 'none' }}>
                    <option value="saida">Saída</option>
                    <option value="entrada">Entrada</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
                <div>
                  <label style={L}>Tipo</label>
                  <select value={eTipo} onChange={e => setETipo(e.target.value as TipoMovimento)} style={{ ...S, appearance: 'none' }}>
                    <option value="pix">PIX</option>
                    <option value="debito">Débito</option>
                    <option value="credito">Crédito</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="receita">Receita</option>
                    <option value="investimento">Investimento</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={L}>Cofre origem</label>
                <select value={eCofreOrigem} onChange={e => setECofreOrigem(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  <option value="">— nenhum —</option>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              <div>
                <label style={L}>Cofre destino</label>
                <select value={eCofreDestino} onChange={e => setECofreDestino(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  <option value="">— nenhum —</option>
                  {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              <div>
                <label style={L}>Categoria</label>
                <select value={eCatId} onChange={e => setECatId(e.target.value)} style={{ ...S, appearance: 'none' }}>
                  <option value="">— sem categoria —</option>
                  {categorias.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
                </select>
              </div>
              <div><label style={L}>Observação</label><input value={eObs} onChange={e => setEObs(e.target.value)} placeholder="Opcional..." style={S} /></div>
              {erroEdit && <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#ff6080' }}>{erroEdit}</div>}
              <button type="submit" disabled={loadingAcao} style={{ padding: 13, borderRadius: 12, border: 'none', background: loadingAcao ? '#1a2540' : '#00d4ff', color: loadingAcao ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: loadingAcao ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {loadingAcao ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Excluir */}
      {excluindo && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 28, maxWidth: 360, width: '90%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗑️</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Excluir lançamento?</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>O saldo do cofre será revertido automaticamente.</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setExcluindo(null)} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => handleExcluir(excluindo)} disabled={loadingAcao} style={{ flex: 1, padding: 12, borderRadius: 10, background: '#ff406020', border: '1px solid #ff406060', color: '#ff6080', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>{loadingAcao ? 'Excluindo...' : 'Excluir'}</button>
            </div>
          </div>
        </div>
      )}

      {showIA && (
        <AssistenteIA cofres={cofres} categorias={categorias} onClose={() => setShowIA(false)}
          onSalvo={(novo) => { setLancamentos(prev => [novo, ...prev]); setShowIA(false) }} />
      )}
    </div>
  )
}
