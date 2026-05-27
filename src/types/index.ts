export type TipoCofre = 'banco' | 'cartao' | 'corretora' | 'dinheiro'
export type TipoMovimento = 'pix' | 'debito' | 'credito' | 'dinheiro' | 'investimento' | 'transferencia' | 'receita'
export type NaturezaLancamento = 'entrada' | 'saida' | 'transferencia'
export type TipoCategoria = 'gasto' | 'receita' | 'investimento' | 'transferencia'
export type TipoMeta = 'gasto' | 'investimento' | 'patrimonio' | 'poupanca'
export type PeriodoMeta = 'mensal' | 'anual' | 'unico'
export type TipoInvestimento = 'renda_fixa' | 'acoes' | 'fii' | 'tesouro' | 'cripto' | 'outro'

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
  cartao_detalhe?: CartaoDetalhe | CartaoDetalhe[]
}

export interface CartaoDetalhe {
  id: string
  cofre_id: string
  limite_total: number
  dia_vencimento: number
  dia_fechamento: number
  bandeira?: string
}

export interface Categoria {
  id: string
  user_id?: string
  nome: string
  icone: string
  cor: string
  tipo: TipoCategoria
  ativo: boolean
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
  observacao?: string
  origem_registro: string
  parcelamento_id?: string
  parcela_numero?: number
  created_at: string
  cofre_origem?: Partial<Cofre>
  cofre_destino?: Partial<Cofre>
  categoria?: Partial<Categoria>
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
  categoria?: Partial<Categoria>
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
  cofre?: Partial<Cofre>
  aportes?: Aporte[]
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
  cofre?: Partial<Cofre>
  categoria?: Partial<Categoria>
}

export interface Recorrencia {
  id: string
  user_id: string
  descricao: string
  valor: number
  tipo_movimento: TipoMovimento
  natureza: NaturezaLancamento
  cofre_origem_id?: string | null
  cofre_destino_id?: string | null
  categoria_id?: string | null
  dia_vencimento: number
  ativo: boolean
  proxima_data: string
  created_at: string
  updated_at: string
  cofre_origem?: Partial<Cofre>
  cofre_destino?: Partial<Cofre>
  categoria?: Partial<Categoria>
}

export interface FaturaCartao {
  cofre_id: string
  cofre_nome: string
  limite_total: number
  dia_vencimento: number
  dia_fechamento: number
  bandeira?: string
  total_fatura_atual: number
  limite_disponivel: number
  lancamentos?: Lancamento[]
}

export interface RespostaIA {
  status: 'completo' | 'incompleto' | 'aguardando_tipo' | 'aguardando_cofre' | 'aguardando_categoria' | 'fora_do_escopo'
  mensagem_ia?: string
  lancamento?: {
    descricao: string
    valor: number
    tipo_movimento: TipoMovimento
    natureza: NaturezaLancamento
    cofre_origem_id?: string | null
    cofre_destino_id?: string | null
    categoria_id?: string | null
    cofre_sugerido_id?: string | null
    cofre_sugerido_nome?: string | null
    categoria_sugerida_id?: string | null
    categoria_sugerida_nome?: string | null
    data_lancamento: string
  }
  campo_faltando?: string | null
  pergunta?: string | null
  opcoes?: string[]
}
