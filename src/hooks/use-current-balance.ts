import { useState, useEffect } from 'react'
import { transactionService, settingsService } from '@/services/api'
import { useRealtime } from '@/hooks/use-realtime'

export function useCurrentBalance() {
  const [balance, setBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const calculateBalance = async () => {
    try {
      const [settings, txs] = await Promise.all([
        settingsService.get(),
        transactionService.getAll(),
      ])

      let total = settings?.saldo_inicial || 0

      txs.forEach((tx) => {
        // CAPEX (Obra/Investimento) não altera o saldo operacional
        if (tx.tipo_fluxo === 'capex') return
        if (tx.tipo === 'entrada') {
          total += Number(tx.valor || 0)
        } else if (tx.tipo === 'saida') {
          total -= Number(tx.valor || 0)
        }
      })

      setBalance(total)
    } catch (err) {
      console.error('Error calculating balance', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    calculateBalance()
  }, [])

  useRealtime('transactions', () => {
    calculateBalance()
  })

  useRealtime('settings', () => {
    calculateBalance()
  })

  return { balance, loading, refreshBalance: calculateBalance }
}

export function formatBRL(amount: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount)
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '-'
  try {
    // If it's a YYYY-MM-DD format, extract the parts directly to avoid UTC timezone offset shifts
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (match) {
      const [, year, month, day] = match
      return `${day}/${month}/${year}`
    }

    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(d)
  } catch {
    return dateStr
  }
}
