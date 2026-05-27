'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { nomeMes } from '@/lib/utils'

interface Props {
  mes: number
  ano: number
  lancamentos: any[]
  categorias: any[]
  cofres: any[]
  onClose: () => void
}

interface Analise {
  resumo: string
  pontos_positivos: string[]
  pontos_atencao: string[]
  dicas: string[]
  nota_mes: number
  emoji_mood: string
}

export default function AnaliseIAModal({ mes, ano, lancamentos, categorias, cofres, onClose }: Props) {
  const [analise, setAnalise] = useState<Analise | null>(null)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  async function analisar() {
    setLoading(true); setErro('')
    try {
      const resultado = await api.analisarMes({ mes, ano, lancamentos, categorias, cofres })
      setAnalise(resultado)
    } catch (err: any) {
      setErro('Erro ao analisar: ' + err.message)
    } finally { setLoading(false) }
  }

  // Inicia análise automaticamente ao abrir
  useState(() => { analisar() })

  const notaCor = (nota: number) => nota >= 8 ? '#00e5a0' : nota >= 6 ? '#ff9f43' : '#ff4060'

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 580, background: '#0d1220', border: '1px solid #00d4ff30', borderRadius: 20, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#00d4ff' }}>✦</span> Análise IA — {nomeMes(mes)} {ano}
            </div>
            <div style={{ fontSize: 11, color: '#5a7aa8', marginTop: 2 }}>Gerado pelo Gemini com base nos seus dados</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 22, cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontSize: 32, marginBottom: 12, color: '#00d4ff' }}>✦</div>
              <div style={{ fontSize: 14, color: '#5a7aa8' }}>Analisando seus dados financeiros...</div>
            </div>
          )}

          {erro && (
            <div style={{ background: '#ff406020', border: '1px solid #ff406040', borderRadius: 12, padding: 16, color: '#ff6080', fontSize: 13 }}>
              {erro}
              <button onClick={analisar} style={{ marginTop: 10, display: 'block', padding: '8px 16px', borderRadius: 8, background: '#ff406020', border: '1px solid #ff406040', color: '#ff6080', cursor: 'pointer', fontSize: 12 }}>Tentar novamente</button>
            </div>
          )}

          {analise && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Nota + emoji */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#111827', borderRadius: 14, padding: '16px 20px' }}>
                <div style={{ fontSize: 40 }}>{analise.emoji_mood}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 4 }}>NOTA DO MÊS</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: notaCor(analise.nota_mes) }}>{analise.nota_mes}<span style={{ fontSize: 16, color: '#5a7aa8' }}>/10</span></div>
                </div>
                <div style={{ flex: 2 }}>
                  <div style={{ fontSize: 13, color: '#e8f0ff', lineHeight: 1.6 }}>{analise.resumo}</div>
                </div>
              </div>

              {/* Pontos positivos */}
              {analise.pontos_positivos.length > 0 && (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#00e5a0', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>✅ Pontos positivos</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {analise.pontos_positivos.map((p, i) => (
                      <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#00e5a008', border: '1px solid #00e5a020', borderRadius: 10, padding: '10px 14px' }}>
                        <span style={{ color: '#00e5a0', flexShrink: 0 }}>+</span>
                        <span style={{ fontSize: 13, color: '#e8f0ff', lineHeight: 1.5 }}>{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pontos de atenção */}
              {analise.pontos_atencao.length > 0 && (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#ff9f43', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>⚠️ Pontos de atenção</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {analise.pontos_atencao.map((p, i) => (
                      <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#ff9f4308', border: '1px solid #ff9f4320', borderRadius: 10, padding: '10px 14px' }}>
                        <span style={{ color: '#ff9f43', flexShrink: 0 }}>!</span>
                        <span style={{ fontSize: 13, color: '#e8f0ff', lineHeight: 1.5 }}>{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dicas */}
              {analise.dicas.length > 0 && (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#00d4ff', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>✦ Dicas para o próximo mês</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {analise.dicas.map((d, i) => (
                      <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#00d4ff08', border: '1px solid #00d4ff20', borderRadius: 10, padding: '10px 14px' }}>
                        <span style={{ color: '#00d4ff', flexShrink: 0 }}>{i + 1}.</span>
                        <span style={{ fontSize: 13, color: '#e8f0ff', lineHeight: 1.5 }}>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={analisar} style={{ padding: '10px 0', borderRadius: 10, border: '1px solid #1a2540', background: 'transparent', color: '#5a7aa8', fontSize: 12, cursor: 'pointer' }}>
                ⟳ Gerar nova análise
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
