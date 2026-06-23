// Dados de demonstração para portfólio (sem banco de dados)
import type { Cofre, Lancamento, Categoria } from '@/types'

export const IS_DEMO = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes('xxxx')

export const MOCK_USER = {
  id: 'demo-user-001',
  email: 'demo@finzen.app',
  nome: 'Demo User',
}

export const MOCK_CATEGORIAS: Categoria[] = [
  { id: 'cat-1', nome: 'Alimentação', icone: '🛒', cor: '#00D4FF', tipo: 'gasto', ativo: true },
  { id: 'cat-2', nome: 'Transporte', icone: '🚗', cor: '#9B6DFF', tipo: 'gasto', ativo: true },
  { id: 'cat-3', nome: 'Moradia', icone: '🏠', cor: '#FF9F43', tipo: 'gasto', ativo: true },
  { id: 'cat-4', nome: 'Saúde', icone: '💊', cor: '#FF4060', tipo: 'gasto', ativo: true },
  { id: 'cat-5', nome: 'Lazer', icone: '🎮', cor: '#00E5A0', tipo: 'gasto', ativo: true },
  { id: 'cat-6', nome: 'Educação', icone: '📚', cor: '#FFD166', tipo: 'gasto', ativo: true },
  { id: 'cat-7', nome: 'Salário', icone: '💰', cor: '#00E5A0', tipo: 'receita', ativo: true },
  { id: 'cat-8', nome: 'Freelance', icone: '💻', cor: '#00D4FF', tipo: 'receita', ativo: true },
]

export const MOCK_COFRES: Cofre[] = [
  { id: 'cofre-1', user_id: 'demo', nome: 'Nubank', tipo: 'banco', saldo_atual: 4850.45, saldo_inicial: 0, cor: '#9B6DFF', icone: '🏦', ativo: true, ordem: 1, created_at: '2026-01-01', updated_at: '2026-06-01' },
  { id: 'cofre-2', user_id: 'demo', nome: 'Bradesco', tipo: 'banco', saldo_atual: 2340.00, saldo_inicial: 0, cor: '#FF4060', icone: '🏛', ativo: true, ordem: 2, created_at: '2026-01-01', updated_at: '2026-06-01' },
  { id: 'cofre-3', user_id: 'demo', nome: 'Nubank Gold', tipo: 'cartao', saldo_atual: -1250.80, saldo_inicial: 0, cor: '#9B6DFF', icone: '💳', ativo: true, ordem: 3, created_at: '2026-01-01', updated_at: '2026-06-01', cartao_detalhe: [{ id: 'det-1', cofre_id: 'cofre-3', limite_total: 5000.00, dia_vencimento: 10, dia_fechamento: 3, bandeira: 'Mastercard' }] },
  { id: 'cofre-4', user_id: 'demo', nome: 'XP Investimentos', tipo: 'corretora', saldo_atual: 12500.00, saldo_inicial: 0, cor: '#00E5A0', icone: '📈', ativo: true, ordem: 4, created_at: '2026-01-01', updated_at: '2026-06-01' },
  { id: 'cofre-5', user_id: 'demo', nome: 'Carteira', tipo: 'dinheiro', saldo_atual: 350.00, saldo_inicial: 0, cor: '#FFD166', icone: '💵', ativo: true, ordem: 5, created_at: '2026-01-01', updated_at: '2026-06-01' },
]

const hoje = new Date()
const mes = String(hoje.getMonth() + 1).padStart(2, '0')
const ano = hoje.getFullYear()

export const MOCK_LANCAMENTOS: Lancamento[] = [
  { id: 'l-1', user_id: 'demo', descricao: 'Salário', valor: 6500, tipo_movimento: 'receita', natureza: 'entrada', cofre_destino_id: 'cofre-1', categoria_id: 'cat-7', data_lancamento: `${ano}-${mes}-05`, data_registro: `${ano}-${mes}-05`, origem_registro: 'manual', created_at: `${ano}-${mes}-05`, categoria: MOCK_CATEGORIAS[6] },
  { id: 'l-2', user_id: 'demo', descricao: 'Freelance design', valor: 1200, tipo_movimento: 'receita', natureza: 'entrada', cofre_destino_id: 'cofre-1', categoria_id: 'cat-8', data_lancamento: `${ano}-${mes}-10`, data_registro: `${ano}-${mes}-10`, origem_registro: 'manual', created_at: `${ano}-${mes}-10`, categoria: MOCK_CATEGORIAS[7] },
  { id: 'l-3', user_id: 'demo', descricao: 'Aluguel', valor: 1800, tipo_movimento: 'pix', natureza: 'saida', cofre_origem_id: 'cofre-1', categoria_id: 'cat-3', data_lancamento: `${ano}-${mes}-05`, data_registro: `${ano}-${mes}-05`, origem_registro: 'manual', created_at: `${ano}-${mes}-05`, categoria: MOCK_CATEGORIAS[2] },
  { id: 'l-4', user_id: 'demo', descricao: 'Supermercado Extra', valor: 387.50, tipo_movimento: 'debito', natureza: 'saida', cofre_origem_id: 'cofre-2', categoria_id: 'cat-1', data_lancamento: `${ano}-${mes}-08`, data_registro: `${ano}-${mes}-08`, origem_registro: 'ia', created_at: `${ano}-${mes}-08`, categoria: MOCK_CATEGORIAS[0] },
  { id: 'l-5', user_id: 'demo', descricao: 'Netflix', valor: 55.90, tipo_movimento: 'credito', natureza: 'saida', cofre_origem_id: 'cofre-3', categoria_id: 'cat-5', data_lancamento: `${ano}-${mes}-07`, data_registro: `${ano}-${mes}-07`, origem_registro: 'recorrencia', created_at: `${ano}-${mes}-07`, categoria: MOCK_CATEGORIAS[4] },
  { id: 'l-6', user_id: 'demo', descricao: 'Uber', valor: 42.00, tipo_movimento: 'pix', natureza: 'saida', cofre_origem_id: 'cofre-1', categoria_id: 'cat-2', data_lancamento: `${ano}-${mes}-09`, data_registro: `${ano}-${mes}-09`, origem_registro: 'manual', created_at: `${ano}-${mes}-09`, categoria: MOCK_CATEGORIAS[1] },
  { id: 'l-7', user_id: 'demo', descricao: 'Farmácia', valor: 128.30, tipo_movimento: 'debito', natureza: 'saida', cofre_origem_id: 'cofre-2', categoria_id: 'cat-4', data_lancamento: `${ano}-${mes}-11`, data_registro: `${ano}-${mes}-11`, origem_registro: 'manual', created_at: `${ano}-${mes}-11`, categoria: MOCK_CATEGORIAS[3] },
  { id: 'l-8', user_id: 'demo', descricao: 'Curso TypeScript', valor: 297.00, tipo_movimento: 'credito', natureza: 'saida', cofre_origem_id: 'cofre-3', categoria_id: 'cat-6', data_lancamento: `${ano}-${mes}-12`, data_registro: `${ano}-${mes}-12`, origem_registro: 'ia', created_at: `${ano}-${mes}-12`, categoria: MOCK_CATEGORIAS[5] },
  { id: 'l-9', user_id: 'demo', descricao: 'iFood', valor: 89.70, tipo_movimento: 'pix', natureza: 'saida', cofre_origem_id: 'cofre-1', categoria_id: 'cat-1', data_lancamento: `${ano}-${mes}-13`, data_registro: `${ano}-${mes}-13`, origem_registro: 'ia', created_at: `${ano}-${mes}-13`, categoria: MOCK_CATEGORIAS[0] },
  { id: 'l-10', user_id: 'demo', descricao: 'Spotify', valor: 21.90, tipo_movimento: 'credito', natureza: 'saida', cofre_origem_id: 'cofre-3', categoria_id: 'cat-5', data_lancamento: `${ano}-${mes}-07`, data_registro: `${ano}-${mes}-07`, origem_registro: 'recorrencia', created_at: `${ano}-${mes}-07`, categoria: MOCK_CATEGORIAS[4] },
]

export const MOCK_HISTORICO_MESES = [
  { label: 'Jan/26', receitas: 6500, gastos: 4200, saldo: 2300 },
  { label: 'Fev/26', receitas: 6500, gastos: 3800, saldo: 2700 },
  { label: 'Mar/26', receitas: 7800, gastos: 4500, saldo: 3300 },
  { label: 'Abr/26', receitas: 6500, gastos: 5100, saldo: 1400 },
  { label: 'Mai/26', receitas: 8200, gastos: 4300, saldo: 3900 },
  { label: `Jun/26`, receitas: 7700, gastos: 2822, saldo: 4878 },
]

export const MOCK_METAS = [
  { id: 'm-1', descricao: 'Limite Alimentação', valor_alvo: 1000, tipo: 'gasto', categoria_id: 'cat-1', categoria: MOCK_CATEGORIAS[0] },
  { id: 'm-2', descricao: 'Economizar para Viagem', valor_alvo: 15000, valor_atual: 12500, tipo: 'poupanca', categoria_id: 'cat-7', categoria: MOCK_CATEGORIAS[6] },
]

export const MOCK_INVESTIMENTOS = [
  { id: 'i-1', descricao: 'Tesouro Direto 2029', tipo: 'tesouro', saldo_atual: 5000, rentabilidade_anual: 11.5, cofre_id: 'cofre-4', cofre: MOCK_COFRES[3], aportes: [] },
  { id: 'i-2', descricao: 'Fundo Imobiliário ALZR11', tipo: 'fii', saldo_atual: 7500, rentabilidade_anual: 9.8, cofre_id: 'cofre-4', cofre: MOCK_COFRES[3], aportes: [] },
]

export const MOCK_PARCELAMENTOS = [
  { id: 'p-1', descricao: 'iPhone 15 Pro', valor_total: 4800, valor_parcela: 400, num_parcelas: 12, parcelas_pagas: 3, cofre_id: 'cofre-3', cofre: MOCK_COFRES[2], categoria_id: 'cat-5', categoria: MOCK_CATEGORIAS[4] },
  { id: 'p-2', descricao: 'MacBook Air', valor_total: 20000, valor_parcela: 833.33, num_parcelas: 24, parcelas_pagas: 8, cofre_id: 'cofre-3', cofre: MOCK_COFRES[2], categoria_id: 'cat-6', categoria: MOCK_CATEGORIAS[5] },
]

export const MOCK_RECORRENCIAS = [
  { id: 'r-1', descricao: 'Netflix', valor: 55.90, natureza: 'saida', tipo_movimento: 'credito', dia_vencimento: 7, proxima_data: `${ano}-${mes}-07`, cofre_origem_id: 'cofre-3', cofre_origem: MOCK_COFRES[2], categoria_id: 'cat-5', categoria: MOCK_CATEGORIAS[4] },
  { id: 'r-2', descricao: 'Spotify', valor: 21.90, natureza: 'saida', tipo_movimento: 'credito', dia_vencimento: 7, proxima_data: `${ano}-${mes}-07`, cofre_origem_id: 'cofre-3', cofre_origem: MOCK_COFRES[2], categoria_id: 'cat-5', categoria: MOCK_CATEGORIAS[4] },
  { id: 'r-3', descricao: 'Aluguel', valor: 1800, natureza: 'saida', tipo_movimento: 'pix', dia_vencimento: 5, proxima_data: `${ano}-${mes}-05`, cofre_origem_id: 'cofre-1', cofre_origem: MOCK_COFRES[0], categoria_id: 'cat-3', categoria: MOCK_CATEGORIAS[2] },
  { id: 'r-4', descricao: 'Salário', valor: 6500, natureza: 'entrada', tipo_movimento: 'receita', dia_vencimento: 5, proxima_data: `${ano}-${mes}-05`, cofre_destino_id: 'cofre-1', cofre_destino: MOCK_COFRES[0], categoria_id: 'cat-7', categoria: MOCK_CATEGORIAS[6] },
]

export const MOCK_FINANCIAMENTOS = [
  { id: 'f-1', descricao: 'Financiamento Apê', valor_total: 350000, valor_financiado: 250000, taxa_juros: 9.5, parcelas_pagas: 36, num_parcelas: 360, valor_parcela: 2100, cofre_id: 'cofre-1', cofre: MOCK_COFRES[0] },
]
