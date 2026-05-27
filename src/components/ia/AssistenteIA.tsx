'use client'
import { useState, useRef, useEffect } from 'react'
import type { Cofre, Categoria } from '@/types'
import { formatMoeda } from '@/lib/utils'
import { api } from '@/lib/api'

interface Mensagem {
  de: 'usuario' | 'ia'
  texto: string
}

interface EstadoLancamento {
  descricao?: string
  valor?: number
  tipo_movimento?: string
  natureza?: string
  cofre_origem_id?: string | null
  cofre_destino_id?: string | null
  categoria_id?: string | null
  data_lancamento?: string
}

interface Props {
  cofres: Cofre[]
  categorias: Categoria[]
  onClose: () => void
  onSalvo: (lancamento: any) => void
}

export default function AssistenteIA({ cofres, categorias, onClose, onSalvo }: Props) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    { de: 'ia', texto: 'Olá! 👋 Me diga um gasto, receita ou investimento em linguagem natural.\n\nEx: "gastei 50 reais" ou "recebi meu salário de 5000"' },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string>('idle')
  const [opcoes, setOpcoes] = useState<string[]>([])
  const [lancamentoPendente, setLancamentoPendente] = useState<EstadoLancamento | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight)
  }, [mensagens, opcoes])

  const SUGESTOES = ['Gastei 50 reais', 'Recebi meu salário', 'Paguei a fatura do cartão']

  function addMsg(m: Mensagem) {
    setMensagens(prev => [...prev, m])
  }

  // Encontra cofre por nome (case-insensitive)
  function encontrarCofrePorNome(nome: string): Cofre | undefined {
    return cofres.find(c => c.nome.toLowerCase() === nome.toLowerCase())
  }

  // Encontra categoria por nome
  function encontrarCategoriaPorNome(nome: string): Categoria | undefined {
    return categorias.find(c => c.nome.toLowerCase() === nome.toLowerCase())
  }

  async function enviarParaIA(texto: string, historicoAtual: Mensagem[]) {
    setLoading(true)
    try {
      const res = await fetch('/api/v1/ia/interpretar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensagem: texto,
          cofres: cofres.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo, saldo_atual: c.saldo_atual })),
          categorias: categorias.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo })),
          historico: historicoAtual.slice(-6), // últimas 6 mensagens de contexto
        }),
      })
      const data = await res.json()

      if (data.erro) {
        addMsg({ de: 'ia', texto: 'Desculpe, tive um problema técnico. Tente novamente.' })
        return
      }

      addMsg({ de: 'ia', texto: data.mensagem_ia || 'Como posso ajudar?' })
      setStatus(data.status)

      if (data.status === 'completo' && data.lancamento) {
        setLancamentoPendente(data.lancamento)
        setOpcoes([])
        setConfirmando(true)
      } else if (data.status === 'fora_do_escopo') {
        setOpcoes([])
        setLancamentoPendente(null)
        setConfirmando(false)
      } else {
        // aguardando_tipo, aguardando_cofre, aguardando_categoria
        setOpcoes(data.opcoes || [])
        if (data.lancamento) {
          setLancamentoPendente(prev => ({ ...(prev || {}), ...data.lancamento }))
        }
        setConfirmando(false)
      }
    } catch {
      addMsg({ de: 'ia', texto: 'Erro de conexão. Tente novamente.' })
    } finally {
      setLoading(false)
    }
  }

  async function enviar(texto?: string) {
    const msg = (texto || input).trim()
    if (!msg || loading) return
    setInput('')
    setOpcoes([])
    setConfirmando(false)

    const novaMsg: Mensagem = { de: 'usuario', texto: msg }
    const novoHistorico = [...mensagens, novaMsg]
    setMensagens(novoHistorico)

    await enviarParaIA(msg, novoHistorico)
  }

  function clicarOpcao(opcao: string) {
    // Quando clica numa opção, envia como se o usuário tivesse digitado
    enviar(opcao)
  }

  async function confirmarLancamento() {
    if (!lancamentoPendente) return
    setLoading(true)
    setConfirmando(false)
    try {
      const { lancamento } = await api.criarLancamento({
        descricao: lancamentoPendente.descricao,
        valor: lancamentoPendente.valor,
        tipo_movimento: lancamentoPendente.tipo_movimento,
        natureza: lancamentoPendente.natureza,
        cofre_origem_id: lancamentoPendente.cofre_origem_id || null,
        cofre_destino_id: lancamentoPendente.cofre_destino_id || null,
        categoria_id: lancamentoPendente.categoria_id || null,
        data_lancamento: lancamentoPendente.data_lancamento || new Date().toISOString().split('T')[0],
        origem_registro: 'ia',
      })
      addMsg({ de: 'ia', texto: `✅ Pronto! ${formatMoeda(lancamentoPendente.valor || 0)} registrado com sucesso! \n\nQuer registrar outro lançamento?` })
      setLancamentoPendente(null)
      setStatus('idle')
      onSalvo(lancamento)
    } catch (err: any) {
      addMsg({ de: 'ia', texto: `Erro ao salvar: ${err.message}` })
      setConfirmando(true)
    } finally {
      setLoading(false)
    }
  }

  function cancelarConfirmacao() {
    setLancamentoPendente(null)
    setConfirmando(false)
    setStatus('idle')
    addMsg({ de: 'ia', texto: 'Ok, cancelei! Me diga o que deseja registrar.' })
  }

  // Cofre pelo id
  function nomeCofre(id: string | null | undefined) {
    if (!id) return null
    return cofres.find(c => c.id === id)?.nome || null
  }

  const TIPO_LABELS: Record<string, string> = {
    pix: 'PIX', debito: 'Débito', credito: 'Crédito', dinheiro: 'Dinheiro',
    receita: 'Receita', investimento: 'Investimento', transferencia: 'Transferência',
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 520, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, display: 'flex', flexDirection: 'column', maxHeight: '82vh' }}>

        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#00d4ff' }}>✦</span> Assistente Finzen
            </div>
            <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>IA especialista em suas finanças</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>✕</button>
        </div>

        {/* Mensagens */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mensagens.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.de === 'usuario' ? 'flex-end' : 'flex-start', gap: 8, alignItems: 'flex-end' }}>
              {m.de === 'ia' && (
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', border: '1px solid #00d4ff44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, color: '#00d4ff', fontWeight: 700 }}>✦</div>
              )}
              <div style={{
                maxWidth: '78%',
                padding: '11px 14px',
                borderRadius: m.de === 'usuario' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: m.de === 'usuario' ? '#00d4ff20' : '#111827',
                border: `1px solid ${m.de === 'usuario' ? '#00d4ff40' : '#1a2540'}`,
                fontSize: 13,
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                color: '#e8f0ff',
              }}>
                {m.texto}
              </div>
            </div>
          ))}

          {/* Opções clicáveis */}
          {!loading && opcoes.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 36, marginTop: 4 }}>
              {opcoes.map((op, i) => (
                <button key={i} onClick={() => clicarOpcao(op)}
                  style={{ padding: '8px 16px', borderRadius: 20, background: '#111827', border: '1px solid #00d4ff40', color: '#00d4ff', fontSize: 13, cursor: 'pointer', fontWeight: 500, transition: 'all 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#00d4ff20' }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#111827' }}
                >
                  {op}
                </button>
              ))}
            </div>
          )}

          {/* Card de confirmação */}
          {!loading && confirmando && lancamentoPendente && (
            <div style={{ marginLeft: 36, background: '#111827', border: '1px solid #00d4ff30', borderRadius: 14, padding: '14px 16px', marginTop: 4 }}>
              <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8 }}>Confirmar lançamento</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                {[
                  { label: '📌 Descrição', val: lancamentoPendente.descricao },
                  { label: '💰 Valor', val: formatMoeda(lancamentoPendente.valor || 0) },
                  { label: '💳 Tipo', val: TIPO_LABELS[lancamentoPendente.tipo_movimento || ''] || lancamentoPendente.tipo_movimento },
                  { label: '🏦 Conta', val: nomeCofre(lancamentoPendente.cofre_origem_id) || nomeCofre(lancamentoPendente.cofre_destino_id) },
                  { label: '🗂 Categoria', val: categorias.find(c => c.id === lancamentoPendente.categoria_id)?.nome },
                ].filter(r => r.val).map((r, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: '#5a7aa8' }}>{r.label}</span>
                    <span style={{ color: '#e8f0ff', fontWeight: 600 }}>{r.val}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={confirmarLancamento}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 10, border: 'none', background: '#00e5a0', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  ✓ Confirmar
                </button>
                <button onClick={cancelarConfirmacao}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 13, cursor: 'pointer' }}>
                  ✕ Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#00d4ff', fontWeight: 700 }}>✦</div>
              <div style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: '16px 16px 16px 4px', padding: '10px 14px', fontSize: 13, color: '#5a7aa8', display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ animation: 'pulse 1s infinite' }}>●</span>
                <span style={{ animationDelay: '0.2s', animation: 'pulse 1s infinite' }}>●</span>
                <span style={{ animationDelay: '0.4s', animation: 'pulse 1s infinite' }}>●</span>
              </div>
            </div>
          )}
        </div>

        {/* Sugestões rápidas */}
        {mensagens.length <= 1 && (
          <div style={{ padding: '6px 14px 0', display: 'flex', gap: 6, overflowX: 'auto' }}>
            {SUGESTOES.map(s => (
              <button key={s} onClick={() => enviar(s)}
                style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 20, background: '#111827', border: '1px solid #1a2540', color: '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={{ padding: '10px 14px 14px', display: 'flex', gap: 10 }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !loading && enviar()}
            placeholder={loading ? 'Aguarde...' : 'Digite aqui...'}
            disabled={loading}
            style={{ flex: 1, background: '#111827', border: '1px solid #1a2540', borderRadius: 12, padding: '12px 14px', color: '#e8f0ff', fontSize: 13, outline: 'none' }}
          />
          <button onClick={() => enviar()} disabled={loading || !input.trim()}
            style={{ width: 44, height: 44, borderRadius: 12, background: loading || !input.trim() ? '#1a2540' : '#00d4ff', border: 'none', cursor: loading || !input.trim() ? 'not-allowed' : 'pointer', fontSize: 18, color: loading || !input.trim() ? '#5a7aa8' : '#05080f', fontWeight: 700 }}>
            ↑
          </button>
        </div>
      </div>
    </div>
  )
}
