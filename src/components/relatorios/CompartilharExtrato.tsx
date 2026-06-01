'use client'
import { useState } from 'react'
import { formatMoeda, nomeMes } from '@/lib/utils'

interface Props {
  lancamentos: any[]
  cofres: any[]
  mes: number
  ano: number
}

export default function CompartilharExtrato({ lancamentos, cofres, mes, ano }: Props) {
  const [loading, setLoading] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const receitas = lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
  const gastos = lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
  const saldo = receitas - gastos
  const patrimonio = cofres.reduce((a: number, c: any) => a + c.saldo_atual, 0)
  const taxaPoup = receitas > 0 ? Math.round(((receitas - gastos) / receitas) * 100) : 0

  // Top 3 categorias
  const porCat: Record<string, number> = {}
  lancamentos.filter(l => l.natureza === 'saida').forEach((l: any) => {
    const nome = l.categoria?.nome || 'Outros'
    porCat[nome] = (porCat[nome] || 0) + l.valor
  })
  const topCats = Object.entries(porCat).sort(([,a],[,b]) => b - a).slice(0, 3)

  async function gerarImagem() {
    setLoading(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 400; canvas.height = 560
      const ctx = canvas.getContext('2d')!

      // Fundo
      ctx.fillStyle = '#05080f'
      ctx.fillRect(0, 0, 400, 560)

      // Gradiente sutil no topo
      const grad = ctx.createLinearGradient(0, 0, 400, 200)
      grad.addColorStop(0, '#091428'); grad.addColorStop(1, '#05080f')
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 400, 200)

      // Logo
      ctx.fillStyle = '#00d4ff'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText('Finzen', 28, 52)
      ctx.fillStyle = '#5a7aa8'
      ctx.font = '11px sans-serif'
      ctx.fillText('Controle Financeiro', 28, 68)

      // Título mês
      ctx.fillStyle = '#e8f0ff'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText(`${nomeMes(mes)} de ${ano}`, 28, 104)

      // Linha separadora
      ctx.fillStyle = '#1a2540'; ctx.fillRect(28, 116, 344, 1)

      // KPIs
      const kpis = [
        { label: 'Receitas', valor: formatMoeda(receitas), cor: '#00e5a0', x: 28 },
        { label: 'Gastos', valor: formatMoeda(gastos), cor: '#ff4060', x: 162 },
        { label: 'Saldo', valor: formatMoeda(saldo), cor: saldo >= 0 ? '#00d4ff' : '#ff4060', x: 296 },
      ]
      kpis.forEach(k => {
        ctx.fillStyle = '#5a7aa8'; ctx.font = '10px sans-serif'
        ctx.fillText(k.label.toUpperCase(), k.x, 148)
        ctx.fillStyle = k.cor; ctx.font = 'bold 15px sans-serif'
        ctx.fillText(k.valor, k.x, 168)
      })

      // Taxa de poupança
      ctx.fillStyle = '#1a2540'; ctx.fillRect(28, 184, 344, 1)
      ctx.fillStyle = '#5a7aa8'; ctx.font = '11px sans-serif'
      ctx.fillText('Taxa de poupança:', 28, 208)
      ctx.fillStyle = taxaPoup >= 20 ? '#00e5a0' : taxaPoup >= 10 ? '#ff9f43' : '#ff4060'
      ctx.font = 'bold 15px sans-serif'
      ctx.fillText(`${taxaPoup}%`, 320, 208)

      // Patrimônio
      ctx.fillStyle = '#1a2540'; ctx.fillRect(28, 220, 344, 1)
      ctx.fillStyle = '#5a7aa8'; ctx.font = '11px sans-serif'
      ctx.fillText('Patrimônio total:', 28, 244)
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 15px sans-serif'
      ctx.fillText(formatMoeda(patrimonio), 320 - ctx.measureText(formatMoeda(patrimonio)).width + 52, 244)

      // Top categorias
      ctx.fillStyle = '#1a2540'; ctx.fillRect(28, 258, 344, 1)
      ctx.fillStyle = '#5a7aa8'; ctx.font = 'bold 10px sans-serif'
      ctx.fillText('MAIORES GASTOS', 28, 280)

      const cores = ['#00d4ff', '#9b6dff', '#ff9f43']
      topCats.forEach(([nome, val], i) => {
        const y = 304 + i * 44
        ctx.fillStyle = cores[i]
        ctx.beginPath(); ctx.arc(40, y - 6, 6, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#e8f0ff'; ctx.font = '13px sans-serif'
        ctx.fillText(nome, 56, y)
        ctx.fillStyle = cores[i]; ctx.font = 'bold 13px sans-serif'
        const valStr = formatMoeda(val)
        ctx.fillText(valStr, 400 - 28 - ctx.measureText(valStr).width, y)
        // Mini barra
        ctx.fillStyle = '#1a2540'; ctx.fillRect(56, y + 6, 288, 3)
        const pct = gastos > 0 ? (val / gastos) * 288 : 0
        ctx.fillStyle = cores[i]; ctx.fillRect(56, y + 6, pct, 3)
      })

      // Rodapé
      ctx.fillStyle = '#1a2540'; ctx.fillRect(28, 496, 344, 1)
      ctx.fillStyle = '#5a7aa8'; ctx.font = '10px sans-serif'
      ctx.fillText('Gerado pelo Finzen · finzen-five.vercel.app', 28, 520)
      ctx.fillStyle = '#00d4ff'; ctx.font = '10px sans-serif'
      ctx.fillText(new Date().toLocaleDateString('pt-BR'), 372 - ctx.measureText(new Date().toLocaleDateString('pt-BR')).width, 520)

      // Download / Share
      canvas.toBlob(async (blob) => {
        if (!blob) return
        const file = new File([blob], `finzen-${ano}-${mes}.png`, { type: 'image/png' })
        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `Finzen — ${nomeMes(mes)} ${ano}` })
        } else {
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url; a.download = `finzen-${ano}-${mes}.png`
          a.click(); URL.revokeObjectURL(url)
        }
      }, 'image/png')
    } catch (err: any) {
      alert('Erro ao gerar imagem: ' + err.message)
    } finally { setLoading(false) }
  }

  return (
    <button onClick={gerarImagem} disabled={loading} style={{ padding: '10px 20px', borderRadius: 12, background: loading ? '#1a2540' : '#ff9f4322', border: `1px solid ${loading ? '#1a2540' : '#ff9f4344'}`, color: loading ? '#5a7aa8' : '#ff9f43', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
      {loading ? '⟳ Gerando...' : '📤 Compartilhar'}
    </button>
  )
}
