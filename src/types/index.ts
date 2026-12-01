export type UserRole = 'basic' | 'intermediate' | 'master'

export interface User {
  id: string
  email: string
  name?: string
  role: UserRole
  ativo?: boolean
  avatar?: string
  created: string
  updated: string
}

export interface ExpenseCategory {
  id: string
  nome: string
  cor?: string
  is_sistema?: boolean
  created_by?: string
  created: string
  updated: string
}

export type TransactionTipo = 'entrada' | 'saida'
export type TipoFluxo = 'operacional' | 'capex'
export type TipoRecebimento = 'particular' | 'plano_saude' | 'outros'
export type FormaPagamento =
  | 'Dinheiro'
  | 'PIX'
  | 'Cartão de crédito'
  | 'Cartão de débito'
  | 'Transferência bancária'
  | 'Boleto'
  | 'Outros'
export type NfNecessaria = 'sim' | 'nao'
export type NfStatus = 'pendente' | 'emitida' | 'nao_aplicavel'
export type TipoDespesa = 'recorrente' | 'eventual'
export type Periodicidade = 'Mensal' | 'Quinzenal' | 'Semanal' | 'Anual' | 'Outra'

export interface Transaction {
  id: string
  tipo: TransactionTipo
  tipo_fluxo?: TipoFluxo
  tipo_recebimento?: TipoRecebimento
  fonte_pagadora?: string
  capex_categoria?: string
  descricao: string
  valor: number
  data: string
  forma_pagamento?: FormaPagamento
  nf_necessaria?: NfNecessaria
  nf_status?: NfStatus
  nf_numero?: string
  categoria?: string // category id
  expand?: {
    categoria?: ExpenseCategory
    created_by?: User
    updated_by?: User
    usuario?: User
  }
  tipo_despesa?: TipoDespesa
  periodicidade?: Periodicidade
  data_vencimento?: string
  data_fim_recorrencia?: string
  data_pagamento?: string
  colaborador_nome?: string
  colaborador_cargo?: string
  mes_referencia?: string
  created_by?: string
  updated_by?: string
  created: string
  updated: string
}

export interface Settings {
  id: string
  saldo_inicial: number
  saldo_inicial_data: string
  alerta_saldo_minimo: number
  updated_by?: string
  created: string
  updated: string
}

export interface AuditLog {
  id: string
  acao: 'create' | 'update' | 'delete'
  entidade: string
  entidade_id?: string
  usuario?: string
  expand?: {
    usuario?: User
  }
  detalhes?: Record<string, unknown>
  created: string
  updated: string
}
