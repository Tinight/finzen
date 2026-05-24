// ─── TIPOS DO BANCO DE DADOS ────────────────────────────

export type TipoCofre = 'banco' | 'cartao' | 'corretora' | 'dinheiro'
export type TipoMovimento = 'pix' | 'debito' | 'credito' | 'dinheiro' | 'investimento' | 'transferencia' | 'receita'
export type NaturezaLancamento = 'entrada' | 'saida' | 'transferencia'
export type TipoCategoria = 'gasto' | 'receita' | 'investimento' | 'transferencia'
export type TipoInvestimento = 'renda_fixa' | 'acoes' | 'fii' | 'tesouro' | 'cripto' | 'outro'
export type TipoMeta = 'gasto' | 'investimento' | 'patrimonio' | 'poupanca'
export type PeriodoMeta = 'mensal' | 'anual' | 'unico'

export interface User {
  id: string
  email: string
  nome: string
  avatar_url?: string
  telegram_chat_id?: number
  created_at: string
  updated_at: string
}

export interface Cofre {
  id: string
  user_id: string
  nome: string
  tipo: TipoCofre
  saldo_atual: number
  saldo_inicial: number
  cor: string
  icone: string
  ativo: boolean
  ordem: number
  created_at: string
  updated_at: string
  cartao_detalhe?: CartaoDetalhe
}

export interface CartaoDetalhe {
  id: string
  cofre_id: string
  limite_total: number
  dia_vencimento: number
  dia_fechamento: number
  bandeira?: string
  created_at: string
}

export interface Categoria {
  id: string
  user_id?: string
  nome: string
  icone: string
  cor: string
  tipo: TipoCategoria
  ativo: boolean
  created_at: string
}

export interface Lancamento {
  id: string
  user_id: string
  descricao: string
  valor: number
  tipo_movimento: TipoMovimento
  natureza: NaturezaLancamento
  cofre_origem_id?: string
  cofre_destino_id?: string
  categoria_id?: string
  data_lancamento: string
  data_registro: string
  parcelamento_id?: string
  parcela_numero?: number
  observacao?: string
  origem_registro: string
  created_at: string
  updated_at: string
  // Joins
  cofre_origem?: Cofre
  cofre_destino?: Cofre
  categoria?: Categoria
}

export interface Parcelamento {
  id: string
  user_id: string
  cofre_id: string
  descricao: string
  valor_total: number
  valor_parcela: number
  num_parcelas: number
  parcelas_pagas: number
  data_primeira: string
  categoria_id?: string
  ativo: boolean
  created_at: string
  cofre?: Cofre
  categoria?: Categoria
}

export interface Financiamento {
  id: string
  user_id: string
  cofre_id: string
  descricao: string
  valor_total: number
  saldo_devedor: number
  valor_parcela: number
  num_parcelas_total: number
  num_parcelas_pagas: number
  dia_vencimento: number
  taxa_juros?: number
  ativo: boolean
  created_at: string
  updated_at: string
  cofre?: Cofre
}

export interface Investimento {
  id: string
  user_id: string
  cofre_id: string
  nome: string
  ticker?: string
  tipo: TipoInvestimento
  quantidade: number
  preco_medio?: number
  saldo_atual: number
  saldo_aportado: number
  ativo: boolean
  created_at: string
  updated_at: string
  cofre?: Cofre
}

export interface Aporte {
  id: string
  user_id: string
  investimento_id: string
  lancamento_id?: string
  cofre_origem_id: string
  valor: number
  quantidade?: number
  preco_unitario?: number
  data_aporte: string
  created_at: string
  investimento?: Investimento
  cofre_origem?: Cofre
}

export interface Meta {
  id: string
  user_id: string
  tipo: TipoMeta
  categoria_id?: string
  descricao: string
  valor_meta: number
  periodo: PeriodoMeta
  data_inicio: string
  data_fim?: string
  ativo: boolean
  created_at: string
  categoria?: Categoria
  valor_atual?: number
  percentual?: number
  status?: 'ok' | 'alerta' | 'estourado'
}

// ─── TIPOS DA IA ────────────────────────────────────────

export interface RespostaIA {
  status: 'completo' | 'incompleto'
  lancamento?: {
    descricao: string
    valor: number
    tipo_movimento: TipoMovimento
    natureza: NaturezaLancamento
    cofre_sugerido_id?: string
    cofre_sugerido_nome?: string
    categoria_sugerida_id?: string
    categoria_sugerida_nome?: string
    data_lancamento: string
  }
  campo_faltando?: string
  pergunta?: string
  mensagem_confirmacao?: string
}

// ─── TIPOS DO DASHBOARD ─────────────────────────────────

export interface ResumoDashboard {
  patrimonio: {
    total: number
    ativos: number
    dividas: number
    variacao_mensal: number
    variacao_percentual: number
  }
  fluxo_mes: {
    receitas: number
    gastos: number
    saldo: number
    taxa_poupanca: number
  }
  cofres: Cofre[]
  por_categoria: { categoria: Categoria; valor: number; percentual: number }[]
  ultimos_lancamentos: Lancamento[]
  alertas: Alerta[]
  metas: Meta[]
}

export interface Alerta {
  tipo: 'fatura_vencendo' | 'limite_proximo' | 'meta_estouro' | 'parcela_vencendo'
  titulo: string
  mensagem: string
  severidade: 'info' | 'aviso' | 'critico'
  link?: string
}

export interface EvolucaoMes {
  mes: string
  patrimonio: number
  entrou: number
  saiu: number
  taxa_poupanca: number
}
