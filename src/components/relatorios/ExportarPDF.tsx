'use client'
import { useState } from 'react'
import { formatMoeda, nomeMes, LABELS_TIPO } from '@/lib/utils'

interface LancSimples {
  valor: number; natureza: string; tipo_movimento: string
  data_lancamento: string; categoria?: any; cofre_origem?: any
  descricao: string
}

interface Props {
  lancamentos: LancSimples[]
  cofres: any[]
  mes?: number
  ano?: number
}

export default function ExportarPDF({ lancamentos, cofres, mes, ano }: Props) {
  const [loading, setLoading] = useState(false)

  async function exportar() {
    setLoading(true)
    try {
      // Importação dinâmica para não quebrar o SSR
      const jsPDF = (await import('jspdf')).default
      const autoTable = (await import('jspdf-autotable')).default

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const agora = new Date()
      const titulo = mes && ano ? `Relatório Finzen — ${nomeMes(mes)} de ${ano}` : `Relatório Finzen — ${agora.toLocaleDateString('pt-BR')}`

      // Header
      doc.setFillColor(5, 8, 15)
      doc.rect(0, 0, 210, 30, 'F')
      doc.setTextColor(0, 212, 255)
      doc.setFontSize(20)
      doc.setFont('helvetica', 'bold')
      doc.text('Finzen', 14, 14)
      doc.setFontSize(10)
      doc.setTextColor(90, 122, 168)
      doc.setFont('helvetica', 'normal')
      doc.text('Controle Financeiro Pessoal', 14, 21)
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(11)
      doc.text(titulo, 210 - 14, 14, { align: 'right' })
      doc.setFontSize(9)
      doc.setTextColor(90, 122, 168)
      doc.text(`Gerado em ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, 210 - 14, 21, { align: 'right' })

      let y = 38

      // KPIs
      const receitas = lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0)
      const gastos = lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0)
      const saldo = receitas - gastos
      const patrimonio = cofres.reduce((a: number, c: any) => a + c.saldo_atual, 0)
      const taxaPoup = receitas > 0 ? Math.round(((receitas - gastos) / receitas) * 100) : 0

      doc.setFillColor(13, 18, 32)
      doc.roundedRect(14, y, 182, 28, 3, 3, 'F')
      const kpis = [
        { label: 'Receitas', valor: formatMoeda(receitas), cor: [0, 229, 160] as [number, number, number] },
        { label: 'Gastos', valor: formatMoeda(gastos), cor: [255, 64, 96] as [number, number, number] },
        { label: 'Saldo', valor: formatMoeda(saldo), cor: saldo >= 0 ? [0, 212, 255] as [number, number, number] : [255, 64, 96] as [number, number, number] },
        { label: 'Patrimônio', valor: formatMoeda(patrimonio), cor: [0, 212, 255] as [number, number, number] },
        { label: 'Taxa Poup.', valor: `${taxaPoup}%`, cor: taxaPoup >= 20 ? [0, 229, 160] as [number, number, number] : [255, 159, 67] as [number, number, number] },
      ]
      kpis.forEach((k, i) => {
        const x = 14 + i * 36.4 + 1
        doc.setFontSize(7)
        doc.setTextColor(90, 122, 168)
        doc.text(k.label.toUpperCase(), x + 4, y + 9)
        doc.setFontSize(10)
        doc.setTextColor(...k.cor)
        doc.setFont('helvetica', 'bold')
        doc.text(k.valor, x + 4, y + 19)
        doc.setFont('helvetica', 'normal')
      })
      y += 36

      // Cofres
      doc.setFontSize(12); doc.setTextColor(232, 240, 255); doc.setFont('helvetica', 'bold')
      doc.text('Cofres', 14, y); y += 6

      autoTable(doc, {
        startY: y,
        head: [['Cofre', 'Tipo', 'Saldo Atual']],
        body: cofres.map((c: any) => [c.nome, c.tipo, formatMoeda(c.saldo_atual)]),
        styles: { fontSize: 9, cellPadding: 3, textColor: [232, 240, 255], fillColor: [13, 18, 32], lineColor: [26, 37, 64], lineWidth: 0.3 },
        headStyles: { fillColor: [17, 24, 39], textColor: [90, 122, 168], fontStyle: 'bold', fontSize: 8 },
        alternateRowStyles: { fillColor: [10, 14, 26] },
        columnStyles: { 2: { halign: 'right' } },
        margin: { left: 14, right: 14 },
      })
      y = (doc as any).lastAutoTable.finalY + 10

      // Tabela de lançamentos
      doc.setFontSize(12); doc.setTextColor(232, 240, 255); doc.setFont('helvetica', 'bold')
      doc.text('Lançamentos', 14, y); y += 6

      const porCategoria: Record<string, number> = {}
      lancamentos.filter(l => l.natureza === 'saida').forEach(l => {
        const nome = l.categoria?.nome || 'Outros'
        porCategoria[nome] = (porCategoria[nome] || 0) + l.valor
      })

      autoTable(doc, {
        startY: y,
        head: [['Data', 'Descrição', 'Tipo', 'Categoria', 'Natureza', 'Valor']],
        body: lancamentos
          .sort((a, b) => b.data_lancamento.localeCompare(a.data_lancamento))
          .slice(0, 200)
          .map(l => [
            new Date(l.data_lancamento + 'T12:00:00').toLocaleDateString('pt-BR'),
            l.descricao.slice(0, 35),
            LABELS_TIPO[l.tipo_movimento] || l.tipo_movimento,
            (l.categoria?.icone || '') + ' ' + (l.categoria?.nome || '—'),
            l.natureza === 'entrada' ? 'Entrada' : l.natureza === 'saida' ? 'Saída' : 'Transfer.',
            (l.natureza === 'entrada' ? '+' : '') + formatMoeda(l.valor),
          ]),
        styles: { fontSize: 8, cellPadding: 2.5, textColor: [200, 216, 240], fillColor: [13, 18, 32], lineColor: [26, 37, 64], lineWidth: 0.2 },
        headStyles: { fillColor: [17, 24, 39], textColor: [90, 122, 168], fontStyle: 'bold', fontSize: 7.5 },
        alternateRowStyles: { fillColor: [10, 14, 26] },
        columnStyles: { 5: { halign: 'right', fontStyle: 'bold' }, 0: { cellWidth: 20 } },
        margin: { left: 14, right: 14 },
        didParseCell: (data: any) => {
          if (data.column.index === 5 && data.section === 'body') {
            const val = data.cell.text[0] || ''
            data.cell.styles.textColor = val.startsWith('+') ? [0, 229, 160] : [232, 240, 255]
          }
        },
      })

      // Página de categorias se houver muitos dados
      if (Object.keys(porCategoria).length > 0) {
        doc.addPage()
        doc.setFillColor(5, 8, 15)
        doc.rect(0, 0, 210, 16, 'F')
        doc.setFontSize(10); doc.setTextColor(0, 212, 255); doc.setFont('helvetica', 'bold')
        doc.text('Finzen — Gastos por Categoria', 14, 11)
        let cy = 26
        doc.setFontSize(12); doc.setTextColor(232, 240, 255)
        doc.text('Ranking de Gastos por Categoria', 14, cy); cy += 8

        autoTable(doc, {
          startY: cy,
          head: [['Categoria', 'Total', '% dos Gastos']],
          body: Object.entries(porCategoria)
            .sort(([, a], [, b]) => b - a)
            .map(([cat, val]) => [cat, formatMoeda(val), `${gastos > 0 ? Math.round(val / gastos * 100) : 0}%`]),
          styles: { fontSize: 10, cellPadding: 3.5, textColor: [232, 240, 255], fillColor: [13, 18, 32], lineColor: [26, 37, 64], lineWidth: 0.3 },
          headStyles: { fillColor: [17, 24, 39], textColor: [90, 122, 168], fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [10, 14, 26] },
          columnStyles: { 1: { halign: 'right' }, 2: { halign: 'center' } },
          margin: { left: 14, right: 14 },
        })
      }

      // Footer em todas as páginas
      const totalPaginas = doc.getNumberOfPages()
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p)
        doc.setFontSize(8); doc.setTextColor(90, 122, 168); doc.setFont('helvetica', 'normal')
        doc.text(`Finzen — Relatório Financeiro`, 14, 290)
        doc.text(`Página ${p} de ${totalPaginas}`, 210 - 14, 290, { align: 'right' })
      }

      const nomeArquivo = mes && ano ? `finzen-${ano}-${String(mes).padStart(2, '0')}.pdf` : `finzen-relatorio-${agora.toISOString().split('T')[0]}.pdf`
      doc.save(nomeArquivo)
    } catch (err: any) {
      alert('Erro ao gerar PDF: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={exportar}
      disabled={loading}
      style={{ padding: '10px 20px', borderRadius: 12, background: loading ? '#1a2540' : '#00e5a022', border: `1px solid ${loading ? '#1a2540' : '#00e5a044'}`, color: loading ? '#5a7aa8' : '#00e5a0', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
    >
      {loading ? '⟳ Gerando...' : '📄 Exportar PDF'}
    </button>
  )
}
