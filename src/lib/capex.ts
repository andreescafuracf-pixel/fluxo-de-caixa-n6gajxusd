import { Transaction, ExpenseCategory } from '@/types'
import { getTxDate } from '@/lib/utils'
import { CAPEX_TIPO_FLUXO } from './capexConstants'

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

/** Linhas CAPEX a partir das transações — ordenadas pela data de pagamento mais recente. */
export function buildCapexRows(
  transactions: Transaction[],
  categories: ExpenseCategory[],
): CapexRow[] {
  const catName = new Map(categories.map((c) => [c.id, c.nome]))
  return transactions
    .filter(
      (t) => t.tipo === 'saida' && (t as { tipo_fluxo?: string }).tipo_fluxo === CAPEX_TIPO_FLUXO,
    )
    .map((t) => ({
      id: t.id,
      data: getTxDate(t.data_pagamento) || getTxDate(t.data),
      categoria: catName.get(t.categoria) || 'Outros',
      descricao: t.descricao || '',
      fornecedor: t.fonte_pagadora || '',
      valor: Number(t.valor || 0),
      nf: t.nf_numero || '',
      responsavel: t.expand?.created_by?.name || t.created_by || '',
    }))
    .sort((a, b) => b.data.localeCompare(a.data))
}
