'use client'
import { useState, useRef, useEffect } from 'react'
import type { Cofre, Categoria } from '@/types'
import { formatMoeda } from '@/lib/utils'
import { api } from '@/lib/api'

interface Mensagem { de: 'usuario' | 'ia'; texto: string }
interface EstadoLancamento {
  descricao?: string; valor?: number; tipo_movimento?: string; natureza?: string
  cofre_origem_id?: string | null; cofre_destino_id?: string | null
  categoria_id?: string | null; data_lancamento?: string
  num_parcelas?: number | null; valor_parcela?: number | null
}
interface Props { cofres: Cofre[]; categorias: Categoria[]; onClose: () => void; onSalvo: (lancamento: any) => void }

export default function AssistenteIA({ cofres, categorias, onClose, onSalvo }: Props) {
  const [aba, setAba] = useState<'registrar' | 'chat'>('registrar')
  const [mensagens, setMensagens] = useState<Mensagem[]>([{ de: 'ia', texto: 'Olá! 👋 Me diga um gasto, receita ou investimento.\n\nEx: "gastei 50 no débito", "comprei celular 2400 em 12x no crédito", "recebi meu salário de 5000"' }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [opcoes, setOpcoes] = useState<string[]>([])
  const [lancamentoPendente, setLancamentoPendente] = useState<EstadoLancamento | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [isParcelamento, setIsParcelamento] = useState(false)
  const [isRecorrencia, setIsRecorrencia] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const [chatMsgs, setChatMsgs] = useState<Mensagem[]>([{ de: 'ia', texto: 'Olá! Sou seu consultor financeiro. Pergunte qualquer coisa sobre suas finanças!\n\nEx: "Quanto gastei esse mês?", "Qual meu maior gasto?", "Estou no azul?"' }])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight) }, [mensagens, opcoes, confirmando])
  useEffect(() => { chatScrollRef.current?.scrollTo(0, chatScrollRef.current.scrollHeight) }, [chatMsgs])

  const SUGESTOES = ['Gastei 50 reais no débito', 'Comprei algo em 12x no crédito', 'Recebi meu salário']
  const SUGESTOES_CHAT = ['Quanto gastei esse mês?', 'Qual meu maior gasto?', 'Estou no azul?', 'Como está meu patrimônio?']

  function addMsg(m: Mensagem) { setMensagens(prev => [...prev, m]) }

  async function enviarParaIA(texto: string, historicoAtual: Mensagem[]) {
    setLoading(true)
    try {
      const res = await fetch('/api/v1/ia/interpretar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensagem: texto,
          cofres: cofres.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo, saldo_atual: c.saldo_atual })),
          categorias: categorias.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo })),
          historico: historicoAtual.slice(-6),
        }),
      })
      const data = await res.json()
      if (data.erro) { addMsg({ de: 'ia', texto: 'Desculpe, tive um problema técnico. Tente novamente.' }); return }

      addMsg({ de: 'ia', texto: data.mensagem_ia || 'Como posso ajudar?' })

      if (data.status === 'completo' && data.lancamento) {
        setLancamentoPendente(data.lancamento); setOpcoes([]); setConfirmando(true); setIsParcelamento(false)
      } else if (data.status === 'parcelamento' && data.lancamento) {
        setLancamentoPendente(data.lancamento); setOpcoes([]); setConfirmando(true); setIsParcelamento(true); setIsRecorrencia(false)
      } else if (data.status === 'recorrencia' && data.lancamento) {
        setLancamentoPendente(data.lancamento); setOpcoes([]); setConfirmando(true); setIsParcelamento(false); setIsRecorrencia(true)
      } else if (data.status === 'aguardando_categoria') {
        // IA quer que o usuário escolha a categoria
        if (data.lancamento) setLancamentoPendente(prev => ({ ...(prev || {}), ...data.lancamento }))
        const opsCats = data.opcoes?.length > 0 ? data.opcoes : categorias.slice(0, 6).map(c => `${c.icone} ${c.nome}`)
        setOpcoes(opsCats); setConfirmando(false); setIsParcelamento(!!data.lancamento?.num_parcelas)
      } else if (data.status === 'fora_do_escopo') {
        setOpcoes([]); setLancamentoPendente(null); setConfirmando(false); setIsParcelamento(false)
      } else {
        setOpcoes(data.opcoes || [])
        if (data.lancamento) setLancamentoPendente(prev => ({ ...(prev || {}), ...data.lancamento }))
        setConfirmando(false); setIsParcelamento(false)
      }
    } catch { addMsg({ de: 'ia', texto: 'Erro de conexão. Tente novamente.' }) }
    finally { setLoading(false) }
  }

  async function enviar(texto?: string) {
    const msg = (texto || input).trim()
    if (!msg || loading) return
    setInput(''); setOpcoes([]); setConfirmando(false)
    const novaMsg: Mensagem = { de: 'usuario', texto: msg }
    const novoHistorico = [...mensagens, novaMsg]
    setMensagens(novoHistorico)
    await enviarParaIA(msg, novoHistorico)
  }

  async function confirmarLancamento() {
    if (!lancamentoPendente) return
    setLoading(true); setConfirmando(false)
    try {
      if (isRecorrencia && lancamentoPendente) {
        // Criar recorrência
        const { recorrencia } = await api.criarRecorrencia({
          descricao: lancamentoPendente.descricao,
          valor: lancamentoPendente.valor,
          tipo_movimento: lancamentoPendente.tipo_movimento,
          natureza: lancamentoPendente.natureza,
          cofre_origem_id: lancamentoPendente.cofre_origem_id || null,
          cofre_destino_id: lancamentoPendente.cofre_destino_id || null,
          categoria_id: lancamentoPendente.categoria_id || null,
          dia_vencimento: (lancamentoPendente as any).dia_vencimento || 1,
        })
        addMsg({ de: 'ia', texto: `🔁 Recorrência criada! "${lancamentoPendente.descricao}" de ${formatMoeda(lancamentoPendente.valor || 0)} todo dia ${(lancamentoPendente as any).dia_vencimento || 1}. Quer registrar outro?` })
        setLancamentoPendente(null); setIsRecorrencia(false)
        onSalvo(recorrencia)
      } else if (isParcelamento && lancamentoPendente.num_parcelas && lancamentoPendente.num_parcelas > 1) {
        // Criar parcelamento em vez de lançamento simples
        const { parcelamento } = await api.criarParcelamento({
          descricao: lancamentoPendente.descricao,
          valor_total: lancamentoPendente.valor,
          num_parcelas: lancamentoPendente.num_parcelas,
          data_primeira: lancamentoPendente.data_lancamento || new Date().toISOString().split('T')[0],
          cofre_id: lancamentoPendente.cofre_origem_id,
          categoria_id: lancamentoPendente.categoria_id || null,
        })
        addMsg({ de: 'ia', texto: `✅ Parcelamento criado! ${lancamentoPendente.num_parcelas}× de ${formatMoeda(lancamentoPendente.valor_parcela || 0)} (total: ${formatMoeda(lancamentoPendente.valor || 0)}). Os lançamentos foram gerados automaticamente. Quer registrar outro?` })
        setLancamentoPendente(null); setIsParcelamento(false)
        onSalvo(parcelamento)
      } else {
        // Lançamento simples
        const { lancamento } = await api.criarLancamento({
          descricao: lancamentoPendente.descricao, valor: lancamentoPendente.valor,
          tipo_movimento: lancamentoPendente.tipo_movimento, natureza: lancamentoPendente.natureza,
          cofre_origem_id: lancamentoPendente.cofre_origem_id || null,
          cofre_destino_id: lancamentoPendente.cofre_destino_id || null,
          categoria_id: lancamentoPendente.categoria_id || null,
          data_lancamento: lancamentoPendente.data_lancamento || new Date().toISOString().split('T')[0],
          origem_registro: 'ia',
        })
        addMsg({ de: 'ia', texto: `✅ ${formatMoeda(lancamentoPendente.valor || 0)} registrado! Quer registrar outro?` })
        setLancamentoPendente(null); setIsParcelamento(false); setIsRecorrencia(false)
        onSalvo(lancamento)
      }
    } catch (err: any) {
      addMsg({ de: 'ia', texto: `Erro ao salvar: ${err.message}` }); setConfirmando(true)
    } finally { setLoading(false) }
  }

  async function enviarChat(texto?: string) {
    const msg = (texto || chatInput).trim()
    if (!msg || chatLoading) return
    setChatInput('')
    setChatMsgs(prev => [...prev, { de: 'usuario', texto: msg }])
    setChatLoading(true)
    try {
      const res = await fetch('/api/v1/ia/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagem: msg, historico: chatMsgs.slice(-8) }),
      })
      const data = await res.json()
      setChatMsgs(prev => [...prev, { de: 'ia', texto: data.resposta || data.erro || 'Erro inesperado' }])
    } catch { setChatMsgs(prev => [...prev, { de: 'ia', texto: 'Erro de conexão.' }]) }
    finally { setChatLoading(false) }
  }

  const TIPO_LABELS: Record<string, string> = { pix: 'PIX', debito: 'Débito', credito: 'Crédito', dinheiro: 'Dinheiro', receita: 'Receita', investimento: 'Investimento', transferencia: 'Transferência' }
  function nomeCofre(id?: string | null) { return id ? cofres.find(c => c.id === id)?.nome || null : null }
  function nomeCategoria(id?: string | null) { return id ? categorias.find(c => c.id === id)?.nome || null : null }

  const msgBubble = (m: Mensagem, i: number) => (
    <div key={i} style={{ display: 'flex', justifyContent: m.de === 'usuario' ? 'flex-end' : 'flex-start', gap: 8, alignItems: 'flex-end' }}>
      {m.de === 'ia' && <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', border: '1px solid #00d4ff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, color: '#00d4ff', fontWeight: 700 }}>✦</div>}
      <div style={{ maxWidth: '78%', padding: '11px 14px', borderRadius: m.de === 'usuario' ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: m.de === 'usuario' ? '#00d4ff20' : '#111827', border: `1px solid ${m.de === 'usuario' ? '#00d4ff40' : '#1a2540'}`, fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap', color: '#e8f0ff' }}>
        {m.texto}
      </div>
    </div>
  )

  const CardConfirmacao = () => {
    if (!lancamentoPendente) return null
    const rows = [
      { label: '📌 Descrição', val: lancamentoPendente.descricao },
      isParcelamento
        ? { label: '💰 Total', val: `${formatMoeda(lancamentoPendente.valor || 0)} em ${lancamentoPendente.num_parcelas}× de ${formatMoeda(lancamentoPendente.valor_parcela || 0)}` }
        : { label: '💰 Valor', val: formatMoeda(lancamentoPendente.valor || 0) },
      !isParcelamento && { label: '💳 Tipo', val: TIPO_LABELS[lancamentoPendente.tipo_movimento || ''] },
      { label: '🏦 Conta', val: nomeCofre(lancamentoPendente.cofre_origem_id) || nomeCofre(lancamentoPendente.cofre_destino_id) },
      { label: '🗂 Categoria', val: nomeCategoria(lancamentoPendente.categoria_id) },
    ].filter(Boolean).filter(r => (r as any).val) as { label: string; val: string }[]

    return (
      <div style={{ marginLeft: 36, background: '#111827', border: `1px solid ${isParcelamento ? '#9b6dff40' : '#00d4ff30'}`, borderRadius: 14, padding: '14px 16px' }}>
        <div style={{ fontSize: 11, color: isParcelamento ? '#9b6dff' : isRecorrencia ? '#00d4ff' : '#5a7aa8', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: 600 }}>
          {isParcelamento ? '📋 Confirmar Parcelamento' : isRecorrencia ? '🔁 Confirmar Recorrência' : 'Confirmar Lançamento'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#5a7aa8' }}>{r.label}</span>
              <span style={{ color: '#e8f0ff', fontWeight: 600 }}>{r.val}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={confirmarLancamento} style={{ flex: 1, padding: '10px 0', borderRadius: 10, border: 'none', background: isParcelamento ? '#9b6dff' : isRecorrencia ? '#00d4ff' : '#00e5a0', color: isParcelamento || isRecorrencia ? '#fff' : '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            ✓ {isParcelamento ? 'Criar Parcelamento' : isRecorrencia ? 'Criar Recorrência' : 'Confirmar'}
          </button>
          <button onClick={() => { setLancamentoPendente(null); setConfirmando(false); setIsParcelamento(false); addMsg({ de: 'ia', texto: 'Ok, cancelei! Me diga o que deseja registrar.' }) }} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>
            ✕ Cancelar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 520, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, display: 'flex', flexDirection: 'column', maxHeight: '84vh' }}>
        {/* Header */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[{ id: 'registrar', label: '✦ Registrar' }, { id: 'chat', label: '💬 Consultar' }].map(a => (
              <button key={a.id} onClick={() => setAba(a.id as any)} style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${aba === a.id ? '#00d4ff60' : '#1a2540'}`, background: aba === a.id ? '#00d4ff20' : 'transparent', color: aba === a.id ? '#00d4ff' : '#5a7aa8', fontSize: 12, fontWeight: aba === a.id ? 600 : 400, cursor: 'pointer' }}>
                {a.label}
              </button>
            ))}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 22, cursor: 'pointer' }}>✕</button>
        </div>

        {/* ABA REGISTRAR */}
        {aba === 'registrar' && (
          <>
            <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {mensagens.map(msgBubble)}
              {!loading && opcoes.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 36 }}>
                  {opcoes.map((op, i) => (
                    <button key={i} onClick={() => enviar(op)} style={{ padding: '8px 16px', borderRadius: 20, background: '#111827', border: '1px solid #00d4ff40', color: '#00d4ff', fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>{op}</button>
                  ))}
                </div>
              )}
              {!loading && confirmando && <CardConfirmacao />}
              {loading && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#00d4ff', fontWeight: 700 }}>✦</div>
                  <div style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: 13, color: '#5a7aa8' }}>●●●</div>
                </div>
              )}
            </div>
            {mensagens.length <= 1 && (
              <div style={{ padding: '6px 14px 0', display: 'flex', gap: 6, overflowX: 'auto' }}>
                {SUGESTOES.map(s => <button key={s} onClick={() => enviar(s)} style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 20, background: '#111827', border: '1px solid #1a2540', color: '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' }}>{s}</button>)}
              </div>
            )}
            <div style={{ padding: '10px 14px 14px', display: 'flex', gap: 10 }}>
              <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !loading && enviar()} placeholder={loading ? 'Aguarde...' : 'Digite aqui...'} disabled={loading} style={{ flex: 1, background: '#111827', border: '1px solid #1a2540', borderRadius: 12, padding: '12px 14px', color: '#e8f0ff', fontSize: 13, outline: 'none' }} />
              <button onClick={() => enviar()} disabled={loading || !input.trim()} style={{ width: 44, height: 44, borderRadius: 12, background: loading || !input.trim() ? '#1a2540' : '#00d4ff', border: 'none', cursor: loading || !input.trim() ? 'not-allowed' : 'pointer', fontSize: 18, color: loading || !input.trim() ? '#5a7aa8' : '#05080f', fontWeight: 700 }}>↑</button>
            </div>
          </>
        )}

        {/* ABA CHAT */}
        {aba === 'chat' && (
          <>
            <div ref={chatScrollRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {chatMsgs.map(msgBubble)}
              {chatLoading && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#00d4ff', fontWeight: 700 }}>✦</div>
                  <div style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: 13, color: '#5a7aa8' }}>●●●</div>
                </div>
              )}
            </div>
            {chatMsgs.length <= 1 && (
              <div style={{ padding: '6px 14px 0', display: 'flex', gap: 6, overflowX: 'auto' }}>
                {SUGESTOES_CHAT.map(s => <button key={s} onClick={() => enviarChat(s)} style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 20, background: '#111827', border: '1px solid #1a2540', color: '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' }}>{s}</button>)}
              </div>
            )}
            <div style={{ padding: '10px 14px 14px', display: 'flex', gap: 10 }}>
              <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !chatLoading && enviarChat()} placeholder="Pergunte sobre suas finanças..." disabled={chatLoading} style={{ flex: 1, background: '#111827', border: '1px solid #1a2540', borderRadius: 12, padding: '12px 14px', color: '#e8f0ff', fontSize: 13, outline: 'none' }} />
              <button onClick={() => enviarChat()} disabled={chatLoading || !chatInput.trim()} style={{ width: 44, height: 44, borderRadius: 12, background: chatLoading || !chatInput.trim() ? '#1a2540' : '#9b6dff', border: 'none', cursor: chatLoading || !chatInput.trim() ? 'not-allowed' : 'pointer', fontSize: 18, color: chatLoading || !chatInput.trim() ? '#5a7aa8' : '#fff', fontWeight: 700 }}>↑</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
