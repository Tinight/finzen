'use client'
import { useState, useRef, useEffect } from 'react'
import type { Cofre, Categoria, Lancamento, RespostaIA } from '@/types'
import { formatMoeda } from '@/lib/utils'
import { criarLancamento } from '@/lib/api/lancamentos'

interface Mensagem {
  de: 'usuario' | 'ia'
  texto: string
  lancamentoPendente?: RespostaIA['lancamento']
}

interface Props {
  cofres:     Cofre[]
  categorias: Categoria[]
  onClose:    () => void
  onLancamentoSalvo: (lancamento: Lancamento, cofresAtualizados: any[]) => void
}

export default function AssistenteIA({ cofres, categorias, onClose, onLancamentoSalvo }: Props) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([{
    de: 'ia',
    texto: 'Olá! 👋 Me diga um gasto, receita ou investimento.\nEx: "Gastei 50 no mercado débito Bradesco"',
  }])
  const [input,           setInput]           = useState('')
  const [loading,         setLoading]         = useState(false)
  const [pendente,        setPendente]        = useState<RespostaIA | null>(null)
  const [cofresOpcoes,    setCofresOpcoes]    = useState<Cofre[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight)
  }, [mensagens])

  const SUGESTOES = [
    'Gastei 50 no mercado débito Bradesco',
    'Recebi 7200 de salário',
    'Investi 500 na XP',
    'Paguei 89 na farmácia crédito Nubank',
  ]

  async function enviar(texto?: string) {
    const msg = texto || input.trim()
    if (!msg || loading) return
    setInput('')

    setMensagens(prev => [...prev, { de: 'usuario', texto: msg }])
    setLoading(true)

    try {
      const res = await fetch('/api/v1/ia/interpretar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mensagem: msg,
          cofres: cofres.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo })),
          categorias: categorias.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo })),
        })
      })

      const data: RespostaIA = await res.json()

      if (data.status === 'completo' && data.lancamento) {
        setPendente(data)
        setMensagens(prev => [...prev, {
          de: 'ia',
          texto: `✅ Entendido! Confirme o lançamento:\n\n📌 ${data.lancamento!.descricao}\n💰 ${formatMoeda(data.lancamento!.valor)}\n💳 ${data.lancamento!.tipo_movimento.toUpperCase()}\n🏦 ${data.lancamento!.cofre_sugerido_nome || 'Não identificado'}`,
          lancamentoPendente: data.lancamento,
        }])
      } else {
        // Verificar se precisa escolher cofre
        if (data.campo_faltando === 'cofre_origem' || data.campo_faltando === 'cofre') {
          const tiposFiltro = data.lancamento?.tipo_movimento === 'credito' ? ['cartao'] : ['banco', 'dinheiro']
          const opcoes = cofres.filter(c => tiposFiltro.includes(c.tipo))
          setCofresOpcoes(opcoes)
          setPendente(data)
        }
        setMensagens(prev => [...prev, { de: 'ia', texto: data.pergunta || 'Pode me dar mais informações?' }])
      }
    } catch {
      setMensagens(prev => [...prev, { de: 'ia', texto: 'Não entendi. Pode tentar de novo?' }])
    } finally {
      setLoading(false)
    }
  }

  async function confirmarLancamento() {
    if (!pendente?.lancamento) return
    setLoading(true)

    try {
      const l = pendente.lancamento
      // Buscar categoria sugerida
      const catId = l.categoria_sugerida_id || categorias.find(c =>
        c.tipo === (l.natureza === 'entrada' ? 'receita' : 'gasto')
      )?.id

      const novoLancamento = await criarLancamento({
        descricao:        l.descricao,
        valor:            l.valor,
        tipo_movimento:   l.tipo_movimento,
        natureza:         l.natureza,
        cofre_origem_id:  l.cofre_sugerido_id,
        categoria_id:     catId,
        data_lancamento:  l.data_lancamento,
        origem_registro:  'app',
      })

      // Atualizar saldos dos cofres
      const cofresAtualizados = cofres.map(c => {
        if (c.id === l.cofre_sugerido_id && l.natureza === 'saida') {
          return { ...c, saldo_atual: c.saldo_atual - l.valor }
        }
        if (c.id === l.cofre_sugerido_id && l.natureza === 'entrada') {
          return { ...c, saldo_atual: c.saldo_atual + l.valor }
        }
        return c
      })

      onLancamentoSalvo(novoLancamento, cofresAtualizados)
      setMensagens(prev => [...prev, { de: 'ia', texto: `🎉 Salvo com sucesso! ${formatMoeda(l.valor)} registrado.` }])
      setPendente(null)
      setCofresOpcoes([])
    } catch (err: any) {
      setMensagens(prev => [...prev, { de: 'ia', texto: 'Erro ao salvar. Tente novamente.' }])
    } finally {
      setLoading(false)
    }
  }

  function escolherCofre(cofre: Cofre) {
    if (pendente?.lancamento) {
      const novo = { ...pendente, status: 'completo' as const, lancamento: { ...pendente.lancamento!, cofre_sugerido_id: cofre.id, cofre_sugerido_nome: cofre.nome } }
      setPendente(novo)
      setCofresOpcoes([])
      setMensagens(prev => [...prev, {
        de: 'ia',
        texto: `✅ Confirme:\n\n📌 ${novo.lancamento!.descricao}\n💰 ${formatMoeda(novo.lancamento!.valor)}\n💳 ${novo.lancamento!.tipo_movimento.toUpperCase()}\n🏦 ${cofre.nome}`,
        lancamentoPendente: novo.lancamento,
      }])
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#00000080', zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <div style={{
        width: '100%', maxWidth: 520, background: '#0d1220',
        border: '1px solid #1a2540', borderRadius: 20,
        display: 'flex', flexDirection: 'column', maxHeight: '80vh',
      }}>
        {/* Header */}
        <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>✦ Assistente IA</div>
            <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>Registre lançamentos em linguagem natural</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>

        {/* Mensagens */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mensagens.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.de === 'usuario' ? 'flex-end' : 'flex-start', gap: 8, alignItems: 'flex-end' }}>
              {m.de === 'ia' && (
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>✦</div>
              )}
              <div style={{
                maxWidth: '78%', padding: '11px 14px',
                borderRadius: m.de === 'usuario' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: m.de === 'usuario' ? '#00d4ff22' : '#111827',
                border: `1px solid ${m.de === 'usuario' ? '#00d4ff40' : '#1a2540'}`,
                fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap',
              }}>
                {m.texto}
                {/* Botões de confirmar */}
                {m.lancamentoPendente && m.de === 'ia' && pendente?.status === 'completo' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button onClick={confirmarLancamento} disabled={loading} style={{
                      padding: '8px 16px', borderRadius: 10, border: 'none',
                      background: '#00e5a0', color: '#05080f', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    }}>
                      {loading ? 'Salvando...' : '✓ Confirmar'}
                    </button>
                    <button onClick={() => { setPendente(null); setMensagens(prev => [...prev, { de: 'ia', texto: 'Ok! Me conte o lançamento novamente.' }]) }} style={{
                      padding: '8px 16px', borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 12, cursor: 'pointer',
                    }}>
                      ✕ Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Opções de cofre */}
          {cofresOpcoes.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4, marginLeft: 36 }}>
              {cofresOpcoes.map(c => (
                <button key={c.id} onClick={() => escolherCofre(c)} style={{
                  padding: '8px 14px', borderRadius: 10,
                  background: '#111827', border: '1px solid #1a2540',
                  color: '#e8f0ff', fontSize: 12, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  {c.icone} {c.nome}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>✦</div>
              <div style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: '16px 16px 16px 4px', padding: '11px 14px', fontSize: 13, color: '#5a7aa8' }}>
                Processando...
              </div>
            </div>
          )}
        </div>

        {/* Sugestões */}
        <div style={{ padding: '8px 14px 0', display: 'flex', gap: 6, overflowX: 'auto' }}>
          {SUGESTOES.map(s => (
            <button key={s} onClick={() => enviar(s)} style={{
              flexShrink: 0, padding: '5px 12px', borderRadius: 20,
              background: '#111827', border: '1px solid #1a2540',
              color: '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap',
            }}>{s}</button>
          ))}
        </div>

        {/* Input */}
        <div style={{ padding: '10px 14px 14px', display: 'flex', gap: 10 }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && enviar()}
            placeholder="Ex: gastei 45 no almoço débito Bradesco..."
            style={{
              flex: 1, background: '#111827', border: '1px solid #1a2540',
              borderRadius: 12, padding: '12px 14px', color: '#e8f0ff', fontSize: 13,
              outline: 'none',
            }}
          />
          <button onClick={() => enviar()} disabled={loading} style={{
            width: 44, height: 44, borderRadius: 12,
            background: loading ? '#1a2540' : '#00d4ff',
            border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: 18, color: '#05080f', fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>↑</button>
        </div>
      </div>
    </div>
  )
}
