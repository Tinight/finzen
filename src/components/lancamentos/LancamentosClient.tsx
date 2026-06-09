'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import React, { useState, useMemo } from 'react'
import SugestaoCategoria from './SugestaoCategoria'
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
  const [showFiltrosAvancados, setShowFiltrosAvancados] = useState(false)

  // Filtros avançados
  const [busca, setBusca] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [filtroCofre, setFiltroCofre] = useState('')
  const [filtroNatureza, setFiltroNatureza] = useState('')
  const [filtroValorMin, setFiltroValorMin] = useState('')
  const [filtroValorMax, setFiltroValorMax] = useState('')
  const [modoData, setModoData] = useState<'mes' | 'custom'>('mes')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [ordenacao, setOrdenacao] = useState<'data_desc' | 'data_asc' | 'valor_desc' | 'valor_asc'>('data_desc')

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
    setCarregando(true); setFiltroMes(mes); setFiltroAno(ano); setModoData('mes')
    try {
      const { lancamentos: novos } = await api.listarLancamentos({ mes, ano, limit: 500 })
      setLancamentos(novos || [])
    } catch { } finally { setCarregando(false) }
  }

  async function carregarPeriodo(inicio: string, fim: string) {
    if (!inicio || !fim) return
    setCarregando(true)
    try {
      const res = await fetch(`/api/v1/lancamentos?data_inicio=${inicio}&data_fim=${fim}&limit=500`)
      const data = await res.json()
      setLancamentos(data.lancamentos || [])
    } catch { } finally { setCarregando(false) }
  }

  function limparFiltrosAvancados() {
    setBusca(''); setFiltroCategoria(''); setFiltroCofre(''); setFiltroNatureza('')
    setFiltroValorMin(''); setFiltroValorMax(''); setFiltroTipo('todos')
  }

  const filtradosOrdenados = useMemo(() => {
    let lista = lancamentos

    // Tipo de movimento
    if (filtroTipo !== 'todos') lista = lista.filter(l => l.tipo_movimento === filtroTipo)

    // Natureza
    if (filtroNatureza) lista = lista.filter(l => l.natureza === filtroNatureza)

    // Busca por texto
    if (busca.trim()) {
      const q = busca.toLowerCase().trim()
      lista = lista.filter(l =>
        l.descricao.toLowerCase().includes(q) ||
        (l.observacao || '').toLowerCase().includes(q) ||
        ((l.categoria as any)?.nome || '').toLowerCase().includes(q)
      )
    }

    // Categoria
    if (filtroCategoria) lista = lista.filter(l => l.categoria_id === filtroCategoria)

    // Cofre
    if (filtroCofre) lista = lista.filter(l => l.cofre_origem_id === filtroCofre || l.cofre_destino_id === filtroCofre)

    // Valor mínimo
    if (filtroValorMin) lista = lista.filter(l => l.valor >= parseFloat(filtroValorMin))

    // Valor máximo
    if (filtroValorMax) lista = lista.filter(l => l.valor <= parseFloat(filtroValorMax))

    // Ordenação
    return [...lista].sort((a, b) => {
      if (ordenacao === 'data_desc') return b.data_lancamento.localeCompare(a.data_lancamento)
      if (ordenacao === 'data_asc') return a.data_lancamento.localeCompare(b.data_lancamento)
      if (ordenacao === 'valor_desc') return b.valor - a.valor
      return a.valor - b.valor
    })
  }, [lancamentos, filtroTipo, filtroNatureza, busca, filtroCategoria, filtroCofre, filtroValorMin, filtroValorMax, ordenacao])

  const totalEntrada = useMemo(() => filtradosOrdenados.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0), [filtradosOrdenados])
  const totalSaida = useMemo(() => filtradosOrdenados.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0), [filtradosOrdenados])

  const filtrosAtivos = [busca, filtroCategoria, filtroCofre, filtroNatureza, filtroValorMin, filtroValorMax].filter(Boolean).length + (filtroTipo !== 'todos' ? 1 : 0)

  function abrirEditar(l: Lancamento) {
    setEditando(l); setEDescricao(l.descricao); setEValor(String(l.valor))
    setETipo(l.tipo_movimento); setENatureza(l.natureza); setECofreOrigem(l.cofre_origem_id || '')
    setECofreDestino(l.cofre_destino_id || ''); setECatId(l.categoria_id || '')
    setEData(l.data_lancamento); setEObs(l.observacao || ''); setErroEdit('')
  }

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault(); if (!editando) return
    setLoadingAcao(true); setErroEdit('')
    try {
      const { lancamento } = await api.editarLancamento({
        id: editando.id, descricao: eDescricao, valor: parseFloat(eValor),
        tipo_movimento: eTipo, natureza: eNatureza,
        cofre_origem_id: eCofreOrigem || null, cofre_destino_id: eCofreDestino || null,
        categoria_id: eCatId || null, data_lancamento: eData, observacao: eObs || null,
      })
      setLancamentos(prev => prev.map(l => l.id === lancamento.id ? { ...l, ...lancamento } : l))
      setEditando(null)
    } catch (err: any) { setErroEdit(err.message) } finally { setLoadingAcao(false) }
  }

  async function handleExcluir(id: string) {
    setLoadingAcao(true)
    try {
      await api.excluirLancamento(id)
      setLancamentos(prev => prev.filter(l => l.id !== id)); setExcluindo(null)
    } catch (e: any) { alert('Erro ao excluir: ' + e.message) } finally { setLoadingAcao(false) }
  }

  async function importarCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    const texto = await file.text()
    const linhas = texto.split('\n').filter(l => l.trim())
    const header = linhas[0].toLowerCase()
    if (!header.includes('descricao') && !header.includes('valor')) {
      alert('Formato inválido. O CSV precisa ter colunas: data, descricao, valor, tipo, natureza, cofre'); return
    }
    const cols = linhas[0].split(',').map(c => c.trim().toLowerCase())
    const iData = cols.indexOf('data'), iDesc = cols.indexOf('descricao'), iValor = cols.indexOf('valor')
    const iTipo = cols.indexOf('tipo'), iNat = cols.indexOf('natureza'), iCofre = cols.indexOf('cofre')
    let importados = 0
    for (let i = 1; i < linhas.length; i++) {
      const c = linhas[i].split(',').map(s => s.trim().replace(/"/g, ''))
      if (!c[iDesc] || !c[iValor]) continue
      const cofre = cofres.find(x => x.nome.toLowerCase().includes((c[iCofre] || '').toLowerCase()))
      try {
        const natureza: NaturezaLancamento = (c[iNat] as NaturezaLancamento) || 'saida'
        const { lancamento } = await api.criarLancamento({
          descricao: c[iDesc], valor: parseFloat(c[iValor].replace(',', '.')),
          tipo_movimento: (c[iTipo] as TipoMovimento) || 'debito', natureza,
          cofre_origem_id: natureza === 'saida' ? (cofre?.id || null) : null,
          cofre_destino_id: natureza === 'entrada' ? (cofre?.id || null) : null,
          data_lancamento: c[iData] || new Date().toISOString().split('T')[0], origem_registro: 'csv',
        })
        setLancamentos(prev => [lancamento, ...prev]); importados++
      } catch { }
    }
    alert(`${importados} lançamento(s) importado(s) com sucesso!`); e.target.value = ''
  }

  // Importar OFX
  async function importarOFX(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    const texto = await file.text()
    const transacoes: any[] = []
    const regex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi
    let match
    while ((match = regex.exec(texto)) !== null) {
      const bloco = match[1]
      const get = (tag: string) => { const m = bloco.match(new RegExp(`<${tag}>([^<\n\r]+)`)); return m ? m[1].trim() : '' }
      const valor = parseFloat(get('TRNAMT').replace(',', '.'))
      const dtbrute = get('DTPOSTED')
      const fitid = get('FITID') // ID único da transação no banco
      const ano = dtbrute.slice(0, 4), mes = dtbrute.slice(4, 6), dia = dtbrute.slice(6, 8)
      const data = `${ano}-${mes}-${dia}`
      const memo = get('MEMO') || get('NAME') || 'Lançamento OFX'
      const trntype = get('TRNTYPE').toLowerCase()
      if (!valor || !data) continue
      transacoes.push({ valor: Math.abs(valor), data, memo, trntype, fitid, natureza: valor >= 0 ? 'entrada' : 'saida' })
    }
    if (transacoes.length === 0) { alert('Nenhuma transação encontrada no arquivo OFX.'); return }

    // Verificar duplicatas: mesma data + valor + descrição similar
    const chavesDuplicata = new Set(
      lancamentos.map(l => `${l.data_lancamento}_${l.valor}_${l.descricao.slice(0, 15).toLowerCase()}`)
    )

    const cofre = cofres[0]
    let importados = 0; let duplicatas = 0
    for (const t of transacoes) {
      const chave = `${t.data}_${t.valor}_${t.memo.slice(0, 15).toLowerCase()}`
      if (chavesDuplicata.has(chave)) { duplicatas++; continue }
      try {
        const tipo: TipoMovimento = t.trntype === 'credit' ? 'receita' : t.trntype === 'debit' ? 'debito' : 'pix'
        const { lancamento } = await api.criarLancamento({
          descricao: t.memo, valor: t.valor, tipo_movimento: tipo, natureza: t.natureza,
          cofre_origem_id: t.natureza === 'saida' ? (cofre?.id || null) : null,
          cofre_destino_id: t.natureza === 'entrada' ? (cofre?.id || null) : null,
          data_lancamento: t.data, origem_registro: 'ofx',
        })
        setLancamentos(prev => [lancamento, ...prev]); importados++
        chavesDuplicata.add(chave)
      } catch { }
    }
    const msg = duplicatas > 0 ? `${importados} importadas, ${duplicatas} duplicatas ignoradas.` : `${importados} transações importadas!`
    alert(msg); e.target.value = ''
  }

  const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
  const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }
  const anos = [hoje.getFullYear() - 1, hoje.getFullYear(), hoje.getFullYear() + 1]

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Lançamentos</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Rastreamento Completo</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <label style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid #1a2540', background: '#0d1220', color: '#8ba4c8', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            📊 CSV <input type="file" accept=".csv" onChange={importarCSV} style={{ display: 'none' }} />
          </label>
          <label style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid #1a2540', background: '#0d1220', color: '#8ba4c8', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            🏦 OFX <input type="file" accept=".ofx,.qfx" onChange={importarOFX} style={{ display: 'none' }} />
          </label>
          <button onClick={() => setShowIA(true)} style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Novo lançamento</button>
        </div>
      </div>

      {/* Seletor de mês */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: modoData === 'custom' ? 12 : 0, flexWrap: 'wrap' }}>
          <button onClick={() => setModoData(modoData === 'mes' ? 'custom' : 'mes')} style={{ padding: '5px 12px', borderRadius: 20, border: `1px solid ${modoData === 'custom' ? '#9b6dff60' : '#1a2540'}`, background: modoData === 'custom' ? '#9b6dff22' : 'transparent', color: modoData === 'custom' ? '#9b6dff' : '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' }}>📅 Personalizado</button>
          {modoData === 'custom' && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1, flexWrap: 'wrap' }}>
              <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} style={{ padding: '5px 10px', borderRadius: 10, border: '1px solid #1a2540', background: '#111827', color: '#e8f0ff', fontSize: 12 }} />
              <span style={{ color: '#5a7aa8', fontSize: 12 }}>até</span>
              <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} style={{ padding: '5px 10px', borderRadius: 10, border: '1px solid #1a2540', background: '#111827', color: '#e8f0ff', fontSize: 12 }} />
              <button onClick={() => carregarPeriodo(dataInicio, dataFim)} disabled={!dataInicio || !dataFim} style={{ padding: '5px 14px', borderRadius: 20, border: 'none', background: dataInicio && dataFim ? '#9b6dff' : '#1a2540', color: dataInicio && dataFim ? '#fff' : '#5a7aa8', fontSize: 12, cursor: dataInicio && dataFim ? 'pointer' : 'not-allowed' }}>Buscar</button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', flex: 1, paddingBottom: 2, scrollbarWidth: 'none' }}>
            {anos.map(a => (
              <button key={a} onClick={() => carregarMes(filtroMes, a)} style={{ padding: '5px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, flexShrink: 0, background: filtroAno === a ? '#9b6dff22' : 'transparent', border: `1px solid ${filtroAno === a ? '#9b6dff60' : '#1a2540'}`, color: filtroAno === a ? '#9b6dff' : '#5a7aa8' }}>
                {a}
              </button>
            ))}
            <div style={{ width: 1, background: '#1a2540', flexShrink: 0, margin: '0 4px' }} />
            {MESES.map(m => (
              <button key={m.num} onClick={() => carregarMes(m.num, filtroAno)} style={{ padding: '5px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 12, flexShrink: 0, background: filtroMes === m.num ? '#00d4ff22' : 'transparent', border: `1px solid ${filtroMes === m.num ? '#00d4ff60' : '#1a2540'}`, color: filtroMes === m.num ? '#00d4ff' : '#5a7aa8' }}>
                {m.label.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Barra de busca + filtros avançados */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 14, padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 15, color: '#5a7aa8' }}>🔍</span>
            <input
              value={busca} onChange={e => setBusca(e.target.value)}
              placeholder="Buscar por descrição, categoria..."
              style={{ ...S, paddingLeft: 36, marginBottom: 0 }}
            />
          </div>
          <button onClick={() => setShowFiltrosAvancados(!showFiltrosAvancados)} style={{ padding: '10px 16px', borderRadius: 10, border: `1px solid ${showFiltrosAvancados || filtrosAtivos > 0 ? '#00d4ff60' : '#1a2540'}`, background: filtrosAtivos > 0 ? '#00d4ff15' : '#111827', color: filtrosAtivos > 0 ? '#00d4ff' : '#8ba4c8', fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            ⚙ Filtros {filtrosAtivos > 0 ? `(${filtrosAtivos})` : ''}
          </button>
          {filtrosAtivos > 0 && (
            <button onClick={limparFiltrosAvancados} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid #ff406040', background: '#ff406010', color: '#ff6080', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>✕ Limpar</button>
          )}
        </div>

        {showFiltrosAvancados && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #1a2540', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <div>
              <label style={L}>Natureza</label>
              <select value={filtroNatureza} onChange={e => setFiltroNatureza(e.target.value)} style={{ ...S, appearance: 'none' }}>
                <option value="">Todas</option>
                <option value="entrada">Entradas</option>
                <option value="saida">Saídas</option>
                <option value="transferencia">Transferências</option>
              </select>
            </div>
            <div>
              <label style={L}>Categoria</label>
              <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)} style={{ ...S, appearance: 'none' }}>
                <option value="">Todas</option>
                {categorias.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
              </select>
            </div>
            <div>
              <label style={L}>Cofre</label>
              <select value={filtroCofre} onChange={e => setFiltroCofre(e.target.value)} style={{ ...S, appearance: 'none' }}>
                <option value="">Todos</option>
                {cofres.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}
              </select>
            </div>
            <div>
              <label style={L}>Valor mínimo</label>
              <input value={filtroValorMin} onChange={e => setFiltroValorMin(e.target.value)} type="number" placeholder="R$ 0,00" style={S} />
            </div>
            <div>
              <label style={L}>Valor máximo</label>
              <input value={filtroValorMax} onChange={e => setFiltroValorMax(e.target.value)} type="number" placeholder="R$ 9.999,00" style={S} />
            </div>
            <div>
              <label style={L}>Ordenar por</label>
              <select value={ordenacao} onChange={e => setOrdenacao(e.target.value as any)} style={{ ...S, appearance: 'none' }}>
                <option value="data_desc">Data (mais recente)</option>
                <option value="data_asc">Data (mais antigo)</option>
                <option value="valor_desc">Valor (maior)</option>
                <option value="valor_asc">Valor (menor)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Filtros rápidos por tipo */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 4, scrollbarWidth: 'none' }}>
        {TIPOS_FILTRO.map(f => (
          <button key={f.id} onClick={() => setFiltroTipo(f.id)} style={{ padding: '7px 16px', borderRadius: 20, cursor: 'pointer', flexShrink: 0, background: filtroTipo === f.id ? '#00d4ff22' : '#0d1220', border: `1px solid ${filtroTipo === f.id ? '#00d4ff60' : '#1a2540'}`, color: filtroTipo === f.id ? '#00d4ff' : '#5a7aa8', fontSize: 12 }}>{f.label}</button>
        ))}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'Entradas', valor: formatMoeda(totalEntrada), cor: '#00e5a0' },
          { label: 'Saídas', valor: formatMoeda(totalSaida), cor: '#ff4060' },
          { label: 'Saldo', valor: formatMoeda(totalEntrada - totalSaida), cor: totalEntrada - totalSaida >= 0 ? '#00d4ff' : '#ff4060' },
          { label: 'Lançamentos', valor: String(filtradosOrdenados.length), cor: '#9b6dff' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>{k.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: k.cor }}>{k.valor}</div>
          </div>
        ))}
      </div>

      {/* Tabela */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '12px 20px', background: '#111827', borderBottom: '1px solid #1a2540' }} className='tabela-header-desktop hide-mobile'>
          {['Descrição', 'Tipo', 'Origem / Destino', 'Categoria', 'Valor', ''].map((h, i) => (
            <div key={i} style={{ fontSize: 10, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1, textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>

        {carregando ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8', fontSize: 13 }}>Carregando...</div>
        ) : filtradosOrdenados.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#5a7aa8', fontSize: 13 }}>
            {filtrosAtivos > 0 ? 'Nenhum lançamento encontrado com esses filtros.' : `Nenhum lançamento em ${nomeMes(filtroMes)} de ${filtroAno}`}
          </div>
        ) : filtradosOrdenados.map((l, i) => (
          <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '13px 20px', alignItems: 'center', borderBottom: i < filtradosOrdenados.length - 1 ? '1px solid #1a2540' : 'none', background: i % 2 === 0 ? 'transparent' : '#ffffff03' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{(l.categoria as any)?.icone || '💸'}</div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{l.descricao}</div>
                <div style={{ fontSize: 10, color: '#5a7aa8' }}>{formatDataCurta(l.data_lancamento)}{l.observacao ? ` · ${l.observacao}` : ''}</div>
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
                <div><label style={L}>Valor</label><CurrencyInput value={eValor} onChange={(v) => setEValor(v)} style={S} /></div>
                <div><label style={L}>Data</label><input value={eData} onChange={e => setEData(e.target.value)} type="date" required style={S} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={L}>Natureza</label>
                  <select value={eNatureza} onChange={e => setENatureza(e.target.value as NaturezaLancamento)} style={{ ...S, appearance: 'none' }}>
                    <option value="saida">Saída</option><option value="entrada">Entrada</option><option value="transferencia">Transferência</option>
                  </select>
                </div>
                <div>
                  <label style={L}>Tipo</label>
                  <select value={eTipo} onChange={e => setETipo(e.target.value as TipoMovimento)} style={{ ...S, appearance: 'none' }}>
                    <option value="pix">PIX</option><option value="debito">Débito</option><option value="credito">Crédito</option>
                    <option value="dinheiro">Dinheiro</option><option value="receita">Receita</option>
                    <option value="investimento">Investimento</option><option value="transferencia">Transferência</option>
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
                <SugestaoCategoria descricao={eDescricao} categorias={categorias} categoriaSelecionada={eCatId} onSugerir={(id) => setECatId(id)} />
                <select value={eCatId} onChange={e => setECatId(e.target.value)} style={{ ...S, appearance: 'none', marginTop: 6 }}>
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
          onSalvo={(novo) => { if (novo?.data_lancamento) setLancamentos(prev => [novo, ...prev]); setShowIA(false) }} />
      )}
    </div>
  )
}
