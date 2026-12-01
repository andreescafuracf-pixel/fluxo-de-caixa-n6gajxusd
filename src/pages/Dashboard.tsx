import React, { useState, useEffect, useMemo } from 'react'
import { transactionService, categoryService, settingsService } from '@/services/api'
import { Transaction, ExpenseCategory, Settings } from '@/types'
import { formatBRL, formatDateBR } from '@/hooks/use-current-balance'
import { useRealtime } from '@/hooks/use-realtime'
import { Link } from 'react-router-dom'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts'

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  FileCheck,
  BarChart3,
  Calendar,
  X,
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, formatLocalDate, getTxDate } from '@/lib/utils'

type PeriodPreset = 'dia' | 'semana' | 'mes' | 'ano' | 'custom' | 'todos'

// Default boundaries: current month (calculated in local timezone, no UTC shift)
const getMonthBounds = () => {
  const now = new Date()
  return {
    start: formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    end: formatLocalDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  }
}

// Friendly empty state for charts when the selected period has no transactions
const EmptyChartState: React.FC<{ message?: string }> = ({ message }) => (
  <div className="h-full flex flex-col items-center justify-center text-center gap-2">
    <BarChart3 className="h-7 w-7 text-slate-300" />
    <span className="text-xs text-slate-400">{message || 'Sem dados no período selecionado'}</span>
  </div>
)

export const Dashboard: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  // Filters
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('mes')
  const [startDate, setStartDate] = useState<string>(() => getMonthBounds().start)
  const [endDate, setEndDate] = useState<string>(() => getMonthBounds().end)
  const [selectedCategory, setSelectedCategory] = useState<string>('todas')
  const [selectedRecebimento, setSelectedRecebimento] = useState<string>('todos')
  const [selectedTipoDespesa, setSelectedTipoDespesa] = useState<string>('todos')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [txs, cats, sett] = await Promise.all([
        transactionService.getAll(),
        categoryService.getAll(),
        settingsService.get(),
      ])
      setTransactions(txs)
      setCategories(cats)
      setSettings(sett)
    } catch (err) {
      console.error('Dashboard error loading data', err)
    } finally {
      setLoading(false)
    }
  }

  useRealtime('transactions', () => {
    loadData()
  })

  // Calculate Date Boundaries based on Period Preset (local timezone, no UTC shift)
  useEffect(() => {
    const now = new Date()

    if (periodPreset === 'dia') {
      const todayStr = formatLocalDate(now)
      setStartDate(todayStr)
      setEndDate(todayStr)
    } else if (periodPreset === 'semana') {
      const currentDay = now.getDay() // 0 is Sunday, 1 is Monday...
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday)
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
      setStartDate(formatLocalDate(monday))
      setEndDate(formatLocalDate(sunday))
    } else if (periodPreset === 'mes') {
      setStartDate(getMonthBounds().start)
      setEndDate(getMonthBounds().end)
    } else if (periodPreset === 'ano') {
      const firstDay = new Date(now.getFullYear(), 0, 1)
      const lastDay = new Date(now.getFullYear(), 11, 31)
      setStartDate(formatLocalDate(firstDay))
      setEndDate(formatLocalDate(lastDay))
    } else if (periodPreset === 'todos') {
      setStartDate('')
      setEndDate('')
    }
    // Note: if periodPreset === 'custom', preserve existing startDate and endDate
  }, [periodPreset])

  // Filtered List
  const filteredTxs = useMemo(() => {
    return transactions.filter((tx) => {
      // CAPEX (Obra/Investimento) fica fora de todos os KPIs, gráficos e alertas
      if (tx.tipo_fluxo === 'capex') return false
      const txEffectiveDate = getTxDate(
        tx.tipo === 'saida' ? tx.data_pagamento || tx.data : tx.data || tx.data_pagamento,
      )
      if (startDate && txEffectiveDate < startDate) return false
      if (endDate && txEffectiveDate > endDate) return false
      if (selectedCategory !== 'todas' && tx.categoria !== selectedCategory) return false
      if (selectedRecebimento !== 'todos' && tx.tipo_recebimento !== selectedRecebimento)
        return false
      if (selectedTipoDespesa !== 'todos' && tx.tipo_despesa !== selectedTipoDespesa) return false
      return true
    })
  }, [transactions, startDate, endDate, selectedCategory, selectedRecebimento, selectedTipoDespesa])

  // Calculations
  const totalEntradas = useMemo(
    () =>
      filteredTxs.filter((t) => t.tipo === 'entrada').reduce((a, b) => a + Number(b.valor || 0), 0),
    [filteredTxs],
  )

  const totalSaidas = useMemo(
    () =>
      filteredTxs.filter((t) => t.tipo === 'saida').reduce((a, b) => a + Number(b.valor || 0), 0),
    [filteredTxs],
  )

  const resultadoPeriodo = totalEntradas - totalSaidas

  // Saldo Inicial do período
  const saldoInicial = useMemo(() => {
    let base = settings?.saldo_inicial || 0
    if (!startDate) return base
    transactions.forEach((tx) => {
      // CAPEX não altera o saldo operacional
      if (tx.tipo_fluxo === 'capex') return
      const txEffectiveDate = getTxDate(
        tx.tipo === 'saida' ? tx.data_pagamento || tx.data : tx.data || tx.data_pagamento,
      )
      if (txEffectiveDate < startDate) {
        if (tx.tipo === 'entrada') base += Number(tx.valor || 0)
        if (tx.tipo === 'saida') base -= Number(tx.valor || 0)
      }
    })
    return base
  }, [settings, transactions, startDate])

  const saldoAtual = saldoInicial + resultadoPeriodo

  // Days in period
  const daysInPeriod = useMemo(() => {
    if (!startDate || !endDate) return 30
    const d1 = new Date(startDate)
    const d2 = new Date(endDate)
    const diffTime = Math.abs(d2.getTime() - d1.getTime())
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1)
  }, [startDate, endDate])

  const mediaDiariaEntradas = totalEntradas / daysInPeriod
  const mediaDiariaSaidas = totalSaidas / daysInPeriod

  const despesasRecorrentes = useMemo(
    () =>
      filteredTxs
        .filter((t) => t.tipo === 'saida' && t.tipo_despesa === 'recorrente')
        .reduce((a, b) => a + Number(b.valor || 0), 0),
    [filteredTxs],
  )

  const despesasEventuais = useMemo(
    () =>
      filteredTxs
        .filter((t) => t.tipo === 'saida' && t.tipo_despesa === 'eventual')
        .reduce((a, b) => a + Number(b.valor || 0), 0),
    [filteredTxs],
  )

  const qtdNfPendentes = useMemo(
    () => filteredTxs.filter((t) => t.nf_status === 'pendente').length,
    [filteredTxs],
  )

  // --- CHART DATA PREPARATION ---

  // 1. Entradas vs Saídas (Bar Chart grouped by Date)
  const chart1EntradasVsSaidas = useMemo(() => {
    const map: Record<string, { data: string; entradas: number; saidas: number }> = {}
    filteredTxs.forEach((t) => {
      const effectiveDateStr =
        t.tipo === 'saida' ? t.data_pagamento || t.data : t.data || t.data_pagamento
      const dateKey = formatDateBR(effectiveDateStr || '')
      if (!map[dateKey]) map[dateKey] = { data: dateKey, entradas: 0, saidas: 0 }
      if (t.tipo === 'entrada') map[dateKey].entradas += Number(t.valor || 0)
      if (t.tipo === 'saida') map[dateKey].saidas += Number(t.valor || 0)
    })
    return Object.values(map)
  }, [filteredTxs])

  // 2. Evolução Diária do Saldo (Area Chart)
  const chart2EvolucaoSaldo = useMemo(() => {
    let current = saldoInicial
    const sorted = [...filteredTxs].sort((a, b) => {
      const dateA = getTxDate(
        a.tipo === 'saida' ? a.data_pagamento || a.data : a.data || a.data_pagamento,
      )
      const dateB = getTxDate(
        b.tipo === 'saida' ? b.data_pagamento || b.data : b.data || b.data_pagamento,
      )
      return dateA > dateB ? 1 : -1
    })
    const map: Record<string, number> = {}
    sorted.forEach((t) => {
      if (t.tipo === 'entrada') current += Number(t.valor || 0)
      if (t.tipo === 'saida') current -= Number(t.valor || 0)
      const effectiveDateStr =
        t.tipo === 'saida' ? t.data_pagamento || t.data : t.data || t.data_pagamento
      map[formatDateBR(effectiveDateStr || '')] = current
    })
    return Object.entries(map).map(([data, saldo]) => ({ data, saldo }))
  }, [filteredTxs, saldoInicial])

  // 3. Entradas por Origem (Pie Chart)
  const chart3Origem = useMemo(() => {
    let part = 0,
      plano = 0,
      outros = 0
    filteredTxs
      .filter((t) => t.tipo === 'entrada')
      .forEach((t) => {
        if (t.tipo_recebimento === 'particular') part += Number(t.valor || 0)
        else if (t.tipo_recebimento === 'plano_saude') plano += Number(t.valor || 0)
        else outros += Number(t.valor || 0)
      })
    return [
      { name: 'Particular', value: part, color: '#00a8cc' },
      { name: 'Plano de Saúde', value: plano, color: '#0a2540' },
      { name: 'Outros', value: outros, color: '#3b82f6' },
    ].filter((item) => item.value > 0)
  }, [filteredTxs])

  // 4. Particulares vs Planos de Saúde (Bar)
  const chart4PartVsPlano = useMemo(() => {
    const part = filteredTxs
      .filter((t) => t.tipo === 'entrada' && t.tipo_recebimento === 'particular')
      .reduce((a, b) => a + Number(b.valor || 0), 0)
    const plano = filteredTxs
      .filter((t) => t.tipo === 'entrada' && t.tipo_recebimento === 'plano_saude')
      .reduce((a, b) => a + Number(b.valor || 0), 0)
    return [
      { name: 'Particulares', valor: part, fill: '#00a8cc' },
      { name: 'Planos de Saúde', valor: plano, fill: '#0a2540' },
    ]
  }, [filteredTxs])

  // 5. Despesas por Categoria (Horizontal Bar)
  const chart5Categorias = useMemo(() => {
    const map: Record<string, number> = {}
    filteredTxs
      .filter((t) => t.tipo === 'saida')
      .forEach((t) => {
        const catObj = categories.find((c) => c.id === t.categoria)
        const name = catObj ? catObj.nome : 'Outros'
        map[name] = (map[name] || 0) + Number(t.valor || 0)
      })
    return Object.entries(map)
      .map(([categoria, valor]) => ({ categoria, valor }))
      .sort((a, b) => b.valor - a.valor)
  }, [filteredTxs, categories])

  // 6. Principais Despesas (Top 10 Bar)
  const chart6TopDespesas = useMemo(() => {
    return filteredTxs
      .filter((t) => t.tipo === 'saida')
      .map((t) => ({
        descricao: t.descricao.length > 20 ? t.descricao.slice(0, 18) + '...' : t.descricao,
        valor: Number(t.valor || 0),
      }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 10)
  }, [filteredTxs])

  // 7. Recorrentes vs Eventuais (Pie)
  const chart7RecVsEv = useMemo(() => {
    return [
      { name: 'Recorrentes (Fixas)', value: despesasRecorrentes, color: '#0a2540' },
      { name: 'Eventuais (Variáveis)', value: despesasEventuais, color: '#00a8cc' },
    ].filter((item) => item.value > 0)
  }, [despesasRecorrentes, despesasEventuais])

  // 8. Evolução Financeira por Linhas
  const chart8Evolucao = useMemo(() => {
    const map: Record<string, { data: string; entradas: number; saidas: number }> = {}
    filteredTxs.forEach((t) => {
      const effectiveDateStr =
        t.tipo === 'saida' ? t.data_pagamento || t.data : t.data || t.data_pagamento
      const dateKey = formatDateBR(effectiveDateStr || '')
      if (!map[dateKey]) map[dateKey] = { data: dateKey, entradas: 0, saidas: 0 }
      if (t.tipo === 'entrada') map[dateKey].entradas += Number(t.valor || 0)
      if (t.tipo === 'saida') map[dateKey].saidas += Number(t.valor || 0)
    })
    return Object.values(map)
  }, [filteredTxs])

  // Alerts calculations
  const alertaSaldoMinimo = settings?.alerta_saldo_minimo || 500
  const isSaldoBaixo = saldoAtual < alertaSaldoMinimo

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#0a2540]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard Gerencial</h2>
          <p className="text-xs text-slate-500">
            Indicadores de desempenho e saúde financeira da clínica/empresa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={periodPreset} onValueChange={(v) => setPeriodPreset(v as PeriodPreset)}>
            <SelectTrigger className="w-[160px] h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dia">Hoje</SelectItem>
              <SelectItem value="semana">Esta Semana</SelectItem>
              <SelectItem value="mes">Este Mês</SelectItem>
              <SelectItem value="ano">Este Ano</SelectItem>
              <SelectItem value="custom">Período personalizado</SelectItem>
              <SelectItem value="todos">Todo o Histórico</SelectItem>
            </SelectContent>
          </Select>

          {/* Chip do período ativo — sempre visível, mesmo com o dropdown fechado */}
          {(startDate || endDate) && (
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2 h-9 whitespace-nowrap"
              title="Período aplicado nos indicadores e gráficos"
            >
              <Calendar className="h-3 w-3 text-slate-400" />
              {startDate ? formatDateBR(startDate) : 'Início'} –{' '}
              {endDate ? formatDateBR(endDate) : 'Hoje'}
            </span>
          )}

          {/* Custom Date Inputs (De / Até) — exibidos apenas em "Período personalizado" */}
          {periodPreset === 'custom' && (
            <div className="flex items-center gap-1.5 bg-slate-50/70 border border-slate-200 rounded-md px-2 py-0.5 shrink-0">
              <span className="text-[11px] font-medium text-slate-500">De:</span>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  setPeriodPreset('custom')
                }}
                className="h-8 text-xs w-[130px] min-w-[125px] px-1.5 py-1 bg-white border-slate-200 focus-visible:ring-1"
                placeholder="dd/mm/aaaa"
                title="Data inicial (dd/mm/aaaa)"
              />
              <span className="text-[11px] font-medium text-slate-500">Até:</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  setPeriodPreset('custom')
                }}
                className="h-8 text-xs w-[130px] min-w-[125px] px-1.5 py-1 bg-white border-slate-200 focus-visible:ring-1"
                placeholder="dd/mm/aaaa"
                title="Data final (dd/mm/aaaa)"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('')
                    setEndDate('')
                    setPeriodPreset('todos')
                  }}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                  title="Limpar datas"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[150px] h-9 text-xs">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas Categorias</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ALERT SECTION */}
      {(isSaldoBaixo || qtdNfPendentes > 0 || resultadoPeriodo < 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {isSaldoBaixo && (
            <Card className="border-rose-300 bg-rose-50 text-rose-900">
              <CardContent className="p-3.5 flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold">Alerta de Saldo Mínimo!</p>
                  <p>
                    O saldo atual ({formatBRL(saldoAtual)}) está abaixo do limite configurado (
                    {formatBRL(alertaSaldoMinimo)}).
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {qtdNfPendentes > 0 && (
            <Card className="border-amber-300 bg-amber-50 text-amber-900">
              <CardContent className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Receipt className="h-5 w-5 text-amber-600 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold">Notas Fiscais Pendentes</p>
                    <p>
                      Existem <strong>{qtdNfPendentes}</strong> lançamentos aguardando emissão de
                      NF.
                    </p>
                  </div>
                </div>
                <Link
                  to="/pendencias-nf"
                  className="text-xs font-bold text-amber-800 hover:underline"
                >
                  Ver
                </Link>
              </CardContent>
            </Card>
          )}

          {resultadoPeriodo < 0 && (
            <Card className="border-amber-300 bg-amber-50 text-amber-900">
              <CardContent className="p-3.5 flex items-center gap-3">
                <TrendingDown className="h-5 w-5 text-rose-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold">Resultado Negativo no Período</p>
                  <p>As saídas superaram as entradas em {formatBRL(Math.abs(resultadoPeriodo))}.</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* KPI GRID (7 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {/* Saldo Atual */}
        <Card
          className={cn(
            'border-2',
            saldoAtual >= 0 ? 'border-cyan-500/50 bg-cyan-50/30' : 'border-rose-500 bg-rose-50/40',
          )}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Saldo Atual
              </span>
              <Wallet
                className={cn('h-5 w-5', saldoAtual >= 0 ? 'text-cyan-700' : 'text-rose-600')}
              />
            </div>
            <div
              className={cn(
                'text-2xl font-black mt-2',
                saldoAtual >= 0 ? 'text-[#0a2540]' : 'text-rose-800',
              )}
            >
              {formatBRL(saldoAtual)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Saldo acumulado no sistema
            </span>
          </CardContent>
        </Card>

        {/* Total Entradas */}
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Entradas
              </span>
              <TrendingUp className="h-5 w-5 text-cyan-600" />
            </div>
            <div className="text-2xl font-extrabold text-[#0a2540] mt-2">
              {formatBRL(totalEntradas)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Média diária: {formatBRL(mediaDiariaEntradas)}
            </span>
          </CardContent>
        </Card>

        {/* Total Saídas */}
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Saídas
              </span>
              <TrendingDown className="h-5 w-5 text-rose-600" />
            </div>
            <div className="text-2xl font-extrabold text-rose-700 mt-2">
              {formatBRL(totalSaidas)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Média diária: {formatBRL(mediaDiariaSaidas)}
            </span>
          </CardContent>
        </Card>

        {/* Resultado do Período */}
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Resultado no Período
              </span>
              {resultadoPeriodo >= 0 ? (
                <ArrowUpRight className="h-5 w-5 text-cyan-600" />
              ) : (
                <ArrowDownRight className="h-5 w-5 text-rose-600" />
              )}
            </div>
            <div
              className={cn(
                'text-2xl font-extrabold mt-2',
                resultadoPeriodo >= 0 ? 'text-[#0a2540]' : 'text-rose-700',
              )}
            >
              {formatBRL(resultadoPeriodo)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Lucro / Prejuízo do período
            </span>
          </CardContent>
        </Card>

        {/* Despesas Recorrentes */}
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Despesas Recorrentes
            </span>
            <div className="text-xl font-bold text-purple-700 mt-2">
              {formatBRL(despesasRecorrentes)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Compromissos fixos do período
            </span>
          </CardContent>
        </Card>

        {/* Despesas Eventuais */}
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Despesas Eventuais
            </span>
            <div className="text-xl font-bold text-orange-600 mt-2">
              {formatBRL(despesasEventuais)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Gastos variáveis e pontuais
            </span>
          </CardContent>
        </Card>

        {/* NF Pendentes */}
        <Card className="border-amber-200 bg-amber-50/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                NFs Pendentes
              </span>
              <FileCheck className="h-5 w-5 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-800 mt-2">{qtdNfPendentes}</div>
            <Link
              to="/pendencias-nf"
              className="text-[11px] font-semibold text-amber-700 hover:underline mt-1 block"
            >
              Gerenciar pendências →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS GRID (8 Graphs) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Entradas vs Saídas */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              1. Entradas vs. Saídas (Comparativo)
            </CardTitle>
            <CardDescription className="text-xs">
              Barras agrupadas de movimentações diárias.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {chart1EntradasVsSaidas.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart1EntradasVsSaidas}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="data" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="entradas"
                    name="Entradas (R$)"
                    fill="#00a8cc"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar dataKey="saidas" name="Saídas (R$)" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 2. Evolução Diária do Saldo */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              2. Evolução Diária do Saldo
            </CardTitle>
            <CardDescription className="text-xs">
              Curva acumulada de caixa no período.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {chart2EvolucaoSaldo.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart2EvolucaoSaldo}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="data" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    name="Saldo (R$)"
                    stroke="#00a8cc"
                    fill="#cffaff"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 3. Entradas por Origem */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              3. Entradas por Origem
            </CardTitle>
            <CardDescription className="text-xs">
              Distribuição entre Particular, Convênios e Outros.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2 flex items-center justify-center">
            {chart3Origem.length === 0 ? (
              <span className="text-xs text-slate-400">Sem dados no período</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chart3Origem}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {chart3Origem.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 4. Particulares vs Planos de Saúde */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              4. Recebimentos: Particular vs. Convênios
            </CardTitle>
            <CardDescription className="text-xs">Comparativo direto em barras.</CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {totalEntradas === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart4PartVsPlano}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Bar dataKey="valor" name="Total Recebido (R$)" radius={[4, 4, 0, 0]}>
                    {chart4PartVsPlano.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 5. Despesas por Categoria */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              5. Despesas por Categoria
            </CardTitle>
            <CardDescription className="text-xs">
              Maiores centros de custo do período.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {chart5Categorias.length === 0 ? (
              <EmptyChartState message="Sem despesas no período" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={chart5Categorias}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="categoria" type="category" width={110} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Bar dataKey="valor" name="Gasto (R$)" fill="#f43f5e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 6. Principais Despesas (Top 10) */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              6. Top 10 Maiores Despesas
            </CardTitle>
            <CardDescription className="text-xs">
              Ranking dos maiores pagamentos individuais.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {chart6TopDespesas.length === 0 ? (
              <EmptyChartState message="Sem despesas no período" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart6TopDespesas}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="descricao"
                    tick={{ fontSize: 9 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                    height={45}
                  />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Bar dataKey="valor" name="Valor (R$)" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 7. Recorrentes vs Eventuais */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              7. Recorrentes vs. Eventuais
            </CardTitle>
            <CardDescription className="text-xs">
              Proporção entre custos fixos e variáveis.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2 flex items-center justify-center">
            {chart7RecVsEv.length === 0 ? (
              <span className="text-xs text-slate-400">Sem despesas no período</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chart7RecVsEv}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {chart7RecVsEv.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 8. Evolução Financeira por Linhas */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-900">
              8. Tendência e Fluxo no Período
            </CardTitle>
            <CardDescription className="text-xs">
              Linhas de acompanhamento de caixa.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {chart8Evolucao.length === 0 ? (
              <EmptyChartState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart8Evolucao}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="data" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(val: any) => formatBRL(Number(val))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="entradas"
                    name="Entradas"
                    stroke="#00a8cc"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="saidas"
                    name="Saídas"
                    stroke="#e11d48"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
