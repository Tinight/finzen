export function formatMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0)
}

export function formatMoedaCurto(valor: number): string {
  if (Math.abs(valor) >= 1_000_000) return `R$${(valor / 1_000_000).toFixed(1)}M`
  if (Math.abs(valor) >= 1_000) return `R$${(valor / 1_000).toFixed(1)}k`
  return `R$${(valor || 0).toFixed(0)}`
}

export function formatDataCurta(data: string): string {
  const d = new Date(data + 'T00:00:00')
  const hoje = new Date()
  const ontem = new Date(hoje)
  ontem.setDate(ontem.getDate() - 1)
  if (d.toDateString() === hoje.toDateString()) return 'Hoje'
  if (d.toDateString() === ontem.toDateString()) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function nomeMes(mes: number): string {
  const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
  return meses[mes - 1]
}

export function mesAtual() {
  const d = new Date()
  return { mes: d.getMonth() + 1, ano: d.getFullYear() }
}

export const CORES_TIPO: Record<string, string> = {
  pix: '#00D4FF', debito: '#00E5A0', credito: '#9B6DFF', dinheiro: '#FFD166',
  investimento: '#00E5A0', transferencia: '#94A3B8', receita: '#00E5A0',
}

export const LABELS_TIPO: Record<string, string> = {
  pix: 'PIX', debito: 'Débito', credito: 'Crédito', dinheiro: 'Dinheiro',
  investimento: 'Investimento', transferencia: 'Transferência', receita: 'Receita',
}

export const ICONES_COFRE: Record<string, string> = {
  banco: '🏦', cartao: '💳', corretora: '📈', dinheiro: '💵',
}

export const LABELS_COFRE: Record<string, string> = {
  banco: 'Conta bancária', cartao: 'Cartão de crédito', corretora: 'Corretora', dinheiro: 'Dinheiro físico',
}

export function getCartaoDetalhe(cofre: any) {
  if (!cofre?.cartao_detalhe) return null
  return Array.isArray(cofre.cartao_detalhe) ? cofre.cartao_detalhe[0] : cofre.cartao_detalhe
}
