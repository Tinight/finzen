export type TipoCofre = 'banco' | 'cartao' | 'corretora' | 'dinheiro'
export type TipoMovimento = 'pix' | 'debito' | 'credito' | 'dinheiro' | 'investimento' | 'transferencia' | 'receita'
export type NaturezaLancamento = 'entrada' | 'saida' | 'transferencia'
export type TipoCategoria = 'gasto' | 'receita' | 'investimento' | 'transferencia'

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
  created_at: string
  cofre_origem?: Partial<Cofre>
  cofre_destino?: Partial<Cofre>
  categoria?: Partial<Categoria>
}

export interface RespostaIA {
  status: 'completo' | 'incompleto'
  lancamento?: {
    descricao: string
    valor: number
    tipo_movimento: TipoMovimento
    natureza: NaturezaLancamento
    cofre_sugerido_id?: string | null
    cofre_sugerido_nome?: string | null
    categoria_sugerida_id?: string | null
    categoria_sugerida_nome?: string | null
    data_lancamento: string
  }
  campo_faltando?: string | null
  pergunta?: string | null
}
