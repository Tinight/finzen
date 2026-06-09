'use client'
import CurrencyInput from '@/components/ui/CurrencyInput'
import { useState } from 'react'
import { api } from '@/lib/api'
import type { TipoCofre } from '@/types'

interface Props { onConcluir: () => void }

const TIPOS_COFRE: { tipo: TipoCofre; label: string; icone: string; desc: string }[] = [
  { tipo: 'banco', label: 'Conta bancária', icone: '🏦', desc: 'Nubank, Bradesco, Itaú...' },
  { tipo: 'cartao', label: 'Cartão de crédito', icone: '💳', desc: 'Crédito com limite' },
  { tipo: 'dinheiro', label: 'Dinheiro físico', icone: '💵', desc: 'Carteira, cofre em casa' },
  { tipo: 'corretora', label: 'Corretora', icone: '📈', desc: 'XP, Rico, Clear...' },
]

export default function Onboarding({ onConcluir }: Props) {
  const [passo, setPasso] = useState(1)
  const [loading, setLoading] = useState(false)
  const [tipoCofre, setTipoCofre] = useState<TipoCofre>('banco')
  const [nomeCofre, setNomeCofre] = useState('')
  const [saldoCofre, setSaldoCofre] = useState('')
  const [cofreCriado, setCofreCriado] = useState(false)
  const progresso = ((passo - 1) / 3) * 100
  const S: React.CSSProperties = { width: '100%', padding: '12px 16px', background: '#111827', border: '1px solid #1a2540', borderRadius: 12, color: '#e8f0ff', fontSize: 14, outline: 'none' }

  async function criarCofre() {
    if (!nomeCofre.trim()) return
    setLoading(true)
    try {
      await api.criarCofre({ nome: nomeCofre, tipo: tipoCofre, saldo_inicial: Number(saldoCofre) || 0, cor: '#00d4ff', icone: TIPOS_COFRE.find(t => t.tipo === tipoCofre)?.icone || '🏦' })
      setCofreCriado(true)
      setTimeout(() => setPasso(3), 800)
    } catch { } finally { setLoading(false) }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#05080f', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 480, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 24, padding: '40px 32px' }}>
        {/* Botão Skip */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
          <button onClick={onConcluir} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 13, cursor: 'pointer', padding: '4px 8px' }}>
            Pular tutorial →
          </button>
        </div>

        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#5a7aa8', marginBottom: 8 }}>
            <span>Passo {passo} de 4</span><span>{Math.round(progresso)}%</span>
          </div>
          <div style={{ height: 4, background: '#1a2540', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${progresso}%`, background: '#00d4ff', borderRadius: 2, transition: 'width 0.4s ease' }} />
          </div>
        </div>

        {passo === 1 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 60, marginBottom: 20 }}>💰</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#00d4ff', marginBottom: 10 }}>Bem-vindo ao Finzen!</div>
            <div style={{ fontSize: 14, color: '#5a7aa8', lineHeight: 1.7, marginBottom: 32 }}>Em poucos minutos você vai ter controle total das suas finanças. Vamos configurar sua conta juntos.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32, textAlign: 'left' }}>
              {[['⬡','Organize seu dinheiro em cofres'],['✦','Registre gastos com IA por texto'],['📊','Veja relatórios e análises automáticas'],['🔁','Controle recorrências e parcelamentos']].map(([ic, tx], i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#111827', borderRadius: 12, padding: '12px 16px' }}>
                  <span style={{ fontSize: 18, color: '#00d4ff' }}>{ic}</span>
                  <span style={{ fontSize: 13, color: '#e8f0ff' }}>{tx}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setPasso(2)} style={{ width: '100%', padding: 14, borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Começar →</button>
          </div>
        )}

        {passo === 2 && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Adicione seu primeiro cofre</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>Onde está seu dinheiro agora?</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
              {TIPOS_COFRE.map(t => (
                <button key={t.tipo} onClick={() => setTipoCofre(t.tipo)} style={{ padding: '14px 12px', borderRadius: 12, border: `2px solid ${tipoCofre === t.tipo ? '#00d4ff' : '#1a2540'}`, background: tipoCofre === t.tipo ? '#00d4ff15' : '#111827', cursor: 'pointer', textAlign: 'left' }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{t.icone}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#e8f0ff' }}>{t.label}</div>
                  <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>{t.desc}</div>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              <input value={nomeCofre} onChange={e => setNomeCofre(e.target.value)} placeholder={`Ex: ${tipoCofre === 'banco' ? 'Nubank' : tipoCofre === 'cartao' ? 'Nubank Gold' : tipoCofre === 'dinheiro' ? 'Carteira' : 'XP Investimentos'}`} style={S} />
              <CurrencyInput value={saldoCofre} onChange={(v) => setSaldoCofre(v)} placeholder="Saldo atual (R$) — pode ser 0" style={S} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setPasso(3)} style={{ flex: 1, padding: 13, borderRadius: 12, border: '1px solid #1a2540', background: 'transparent', color: '#5a7aa8', fontSize: 13, cursor: 'pointer' }}>Pular</button>
              <button onClick={criarCofre} disabled={loading || !nomeCofre.trim()} style={{ flex: 2, padding: 13, borderRadius: 12, border: 'none', background: cofreCriado ? '#00e5a0' : !nomeCofre.trim() ? '#1a2540' : '#00d4ff', color: '#05080f', fontSize: 13, fontWeight: 700, cursor: !nomeCofre.trim() ? 'not-allowed' : 'pointer' }}>
                {cofreCriado ? '✓ Criado!' : loading ? 'Criando...' : 'Criar cofre →'}
              </button>
            </div>
          </div>
        )}

        {passo === 3 && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Registre com a IA 🤖</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginBottom: 24 }}>Fale naturalmente — a IA entende tudo</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
              {[['Gastei 50 reais no mercado no débito','Gasto simples'],['Comprei celular 2400 em 12x no crédito','Parcelamento'],['Recebi meu salário de 5000','Receita'],['Paguei 800 de aluguel no PIX','Conta fixa']].map(([msg, tag], i) => (
                <div key={i} style={{ background: '#111827', border: '1px solid #1a2540', borderRadius: 10, padding: '10px 14px' }}>
                  <div style={{ fontSize: 12, color: '#e8f0ff', marginBottom: 4 }}>"{msg}"</div>
                  <span style={{ fontSize: 11, color: '#00d4ff', background: '#00d4ff15', padding: '2px 8px', borderRadius: 20 }}>{tag}</span>
                </div>
              ))}
            </div>
            <div style={{ background: '#9b6dff15', border: '1px solid #9b6dff30', borderRadius: 12, padding: '12px 16px', marginBottom: 24, fontSize: 13, color: '#c4a8ff' }}>
              💡 Use o botão <strong style={{ color: '#9b6dff' }}>✦ Registrar lançamento</strong> no Dashboard
            </div>
            <button onClick={() => setPasso(4)} style={{ width: '100%', padding: 14, borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Entendi! →</button>
          </div>
        )}

        {passo === 4 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 60, marginBottom: 20 }}>🚀</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#00e5a0', marginBottom: 10 }}>Tudo pronto!</div>
            <div style={{ fontSize: 14, color: '#5a7aa8', lineHeight: 1.7, marginBottom: 32 }}>Sua conta está configurada. Quanto mais você registrar, mais inteligentes ficam os relatórios e análises.</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 32 }}>
              {[['↕','Lançamentos','/lancamentos'],['⬡','Cofres','/cofres'],['📊','Relatórios','/relatorios'],['🔁','Recorrências','/recorrencias']].map(([ic, lb, hr], i) => (
                <a key={i} href={hr} onClick={onConcluir} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#111827', border: '1px solid #1a2540', borderRadius: 12, padding: '14px 16px', textDecoration: 'none', color: '#e8f0ff' }}>
                  <span style={{ fontSize: 18 }}>{ic}</span><span style={{ fontSize: 13, fontWeight: 500 }}>{lb}</span>
                </a>
              ))}
            </div>
            <button onClick={onConcluir} style={{ width: '100%', padding: 14, borderRadius: 12, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Ir para o Dashboard →</button>
          </div>
        )}
      </div>
    </div>
  )
}
