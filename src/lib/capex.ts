import { Transaction } from '@/types'
import { getTxDate } from '@/lib/utils'
import { CAPEX_TIPO_FLUXO, CAPEX_CATEGORIAS } from './capexConstants'

export interface CapexRow {
  id: string
  data: string
  categoria: string
  descricao: string
  fornecedor: string
  valor: number
  nf: string
  responsavel: string
}

/** Linhas CAPEX a partir das transações — ordenadas pela data de desembolso mais recente. */
export function buildCapexRows(transactions: Transaction[]): CapexRow[] {
  return transactions
    .filter((t) => t.tipo_fluxo === CAPEX_TIPO_FLUXO)
    .map((t) => ({
      id: t.id,
      data: getTxDate(t.data_pagamento) || getTxDate(t.data),
      categoria: t.capex_categoria || 'Outros',
      descricao: t.descricao || '',
      fornecedor: t.fonte_pagadora || '',
      valor: Number(t.valor || 0),
      nf: t.nf_numero || '',
      responsavel: t.expand?.created_by?.name || t.created_by || '',
    }))
    .sort((a, b) => b.data.localeCompare(a.data))
}
