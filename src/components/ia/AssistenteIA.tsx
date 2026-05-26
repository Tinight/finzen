'use client'
import { useState, useRef, useEffect } from 'react'
import type { Cofre, Categoria, RespostaIA } from '@/types'
import { formatMoeda, LABELS_TIPO } from '@/lib/utils'
import { api } from '@/lib/api'

interface Mensagem {
  de: 'usuario' | 'ia'
  texto: string
  confirmar?: boolean
}

interface Props {
  cofres: Cofre[]
  categorias: Categoria[]
  onClose: () => void
  onSalvo: (lancamento: any) => void
}

export default function AssistenteIA({ cofres, categorias, onClose, onSalvo }: Props) {
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    { de: 'ia', texto: 'Olá! 👋 Me diga um gasto, receita ou investimento.\nEx: "Gastei 50 no mercado débito Bradesco"' },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [pendente, setPendente] = useState<RespostaIA | null>(null)
  const [opcoesCofre, setOpcoesCofre] = useState<Cofre[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight) }, [mensagens])

  const SUGESTOES = [
    'Gastei 50 no mercado débito Bradesco',
    'Recebi 7200 de salário',
    'Paguei 89 na farmácia crédito Nubank',
  ]

  function addMsg(m: Mensagem) { setMensagens(prev => [...prev, m]) }

  async function enviar(texto?: string) {
    const msg = (texto || input).trim()
    if (!msg || loading) return
    setInput('')
    addMsg({ de: 'usuario', texto: msg })
    setLoading(true)
    try {
      const data: RespostaIA = await api.interpretarIA(
        msg,
        cofres.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo })),
        categorias.map(c => ({ id: c.id, nome: c.nome, tipo: c.tipo }))
      )

      if (data.status === 'completo' && data.lancamento) {
        setPendente(data)
        addMsg({
          de: 'ia',
          texto: `✅ Confirme o lançamento:\n\n📌 ${data.lancamento.descricao}\n💰 ${formatMoeda(data.lancamento.valor)}\n💳 ${LABELS_TIPO[data.lancamento.tipo_movimento]}\n🏦 ${data.lancamento.cofre_sugerido_nome || 'Não identificado'}`,
          confirmar: true,
        })
      } else {
        if (data.campo_faltando === 'cofre_origem' || data.campo_faltando === 'cofre') {
          const tipos = data.lancamento?.tipo_movimento === 'credito' ? ['cartao'] : ['banco', 'dinheiro']
          setOpcoesCofre(cofres.filter(c => tipos.includes(c.tipo)))
          setPendente(data)
        }
        addMsg({ de: 'ia', texto: data.pergunta || 'Pode me dar mais informações?' })
      }
    } catch (err: any) {
      addMsg({ de: 'ia', texto: `Erro: ${err?.message || 'desconhecido'}` })
    } finally {
      setLoading(false)
    }
  }

  function escolherCofre(cofre: Cofre) {
    if (!pendente?.lancamento) return
    const novo = { ...pendente, status: 'completo' as const, lancamento: { ...pendente.lancamento, cofre_sugerido_id: cofre.id, cofre_sugerido_nome: cofre.nome } }
    setPendente(novo)
    setOpcoesCofre([])
    addMsg({
      de: 'ia',
      texto: `✅ Confirme:\n\n📌 ${novo.lancamento.descricao}\n💰 ${formatMoeda(novo.lancamento.valor)}\n💳 ${LABELS_TIPO[novo.lancamento.tipo_movimento]}\n🏦 ${cofre.nome}`,
      confirmar: true,
    })
  }

  async function confirmar() {
    if (!pendente?.lancamento) return
    setLoading(true)
    try {
      const l = pendente.lancamento
      const catId = l.categoria_sugerida_id ||
        categorias.find(c => c.tipo === (l.natureza === 'entrada' ? 'receita' : 'gasto'))?.id

      const dados: any = {
        descricao: l.descricao,
        valor: l.valor,
        tipo_movimento: l.tipo_movimento,
        natureza: l.natureza,
        categoria_id: catId || null,
        data_lancamento: l.data_lancamento,
        origem_registro: 'app',
      }
      // entrada credita destino, saída/transfer debita origem
      if (l.natureza === 'entrada') dados.cofre_destino_id = l.cofre_sugerido_id
      else dados.cofre_origem_id = l.cofre_sugerido_id

      const { lancamento } = await api.criarLancamento(dados)
      onSalvo(lancamento)
      addMsg({ de: 'ia', texto: `🎉 Salvo! ${formatMoeda(l.valor)} registrado com sucesso.` })
      setPendente(null)
    } catch (err: any) {
      addMsg({ de: 'ia', texto: `Erro ao salvar: ${err.message}` })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#00000088', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 520, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, display: 'flex', flexDirection: 'column', maxHeight: '80vh' }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>✦ Assistente IA</div>
            <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>Registre em linguagem natural</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>

        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mensagens.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.de === 'usuario' ? 'flex-end' : 'flex-start', gap: 8, alignItems: 'flex-end' }}>
              {m.de === 'ia' && <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>✦</div>}
              <div style={{ maxWidth: '78%', padding: '11px 14px', borderRadius: m.de === 'usuario' ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: m.de === 'usuario' ? '#00d4ff22' : '#111827', border: `1px solid ${m.de === 'usuario' ? '#00d4ff40' : '#1a2540'}`, fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {m.texto}
                {m.confirmar && pendente?.status === 'completo' && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button onClick={confirmar} disabled={loading} style={{ padding: '8px 16px', borderRadius: 10, border: 'none', background: '#00e5a0', color: '#05080f', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                      {loading ? 'Salvando...' : '✓ Confirmar'}
                    </button>
                    <button onClick={() => { setPendente(null); addMsg({ de: 'ia', texto: 'Ok, cancelado. Me conte de novo.' }) }} style={{ padding: '8px 16px', borderRadius: 10, background: '#1a2540', border: '1px solid #223058', color: '#8ba4c8', fontSize: 12, cursor: 'pointer' }}>
                      ✕ Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {opcoesCofre.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 36 }}>
              {opcoesCofre.map(c => (
                <button key={c.id} onClick={() => escolherCofre(c)} style={{ padding: '8px 14px', borderRadius: 10, background: '#111827', border: '1px solid #1a2540', color: '#e8f0ff', fontSize: 12, cursor: 'pointer' }}>
                  {c.icone} {c.nome}
                </button>
              ))}
            </div>
          )}
          {loading && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#00d4ff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>✦</div>
              <div style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: '16px 16px 16px 4px', padding: '11px 14px', fontSize: 13, color: '#5a7aa8' }}>Processando...</div>
            </div>
          )}
        </div>

        <div style={{ padding: '8px 14px 0', display: 'flex', gap: 6, overflowX: 'auto' }}>
          {SUGESTOES.map(s => (
            <button key={s} onClick={() => enviar(s)} style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 20, background: '#111827', border: '1px solid #1a2540', color: '#5a7aa8', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap' }}>{s}</button>
          ))}
        </div>

        <div style={{ padding: '10px 14px 14px', display: 'flex', gap: 10 }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()} placeholder="Ex: gastei 45 no almoço débito Bradesco..." style={{ flex: 1, background: '#111827', border: '1px solid #1a2540', borderRadius: 12, padding: '12px 14px', color: '#e8f0ff', fontSize: 13 }} />
          <button onClick={() => enviar()} disabled={loading} style={{ width: 44, height: 44, borderRadius: 12, background: loading ? '#1a2540' : '#00d4ff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 18, color: '#05080f', fontWeight: 700 }}>↑</button>
        </div>
      </div>
    </div>
  )
}
