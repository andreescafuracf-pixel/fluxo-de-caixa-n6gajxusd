import React, { useState, useEffect, useMemo } from 'react'
import { transactionService, categoryService, settingsService, userService } from '@/services/api'
import { Transaction, ExpenseCategory, Settings, User } from '@/types'
import { formatBRL, formatDateBR } from '@/hooks/use-current-balance'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { exportToExcel, exportToPDF } from '@/lib/exportUtils'
import { buildCapexRows, CapexRow } from '@/lib/capex'
import { CAPEX_TIPO_FLUXO } from '@/lib/capexConstants'
import { canAccessCapex } from '@/lib/capexAccess'
import { CapexEditDialog } from '@/components/capex/CapexEditDialog'

import {
  Search,
  FileSpreadsheet,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  Loader2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { Label } from '@/components/ui/label'
import { cn, formatLocalDate, getTxDate } from '@/lib/utils'

type PeriodPreset = 'dia' | 'semana' | 'mes' | 'ano' | 'custom' | 'todos'

export const Planilhas: React.FC = () => {
  const { toast } = useToast()
  const { role, user } = useAuth()
  const canDelete = role === 'master'
  const isMaster = role === 'master'
  const canCapex = canAccessCapex(user)

  const [activeTab, setActiveTab] = useState<'entradas' | 'saidas' | 'capex'>(
    canCapex ? 'capex' : 'entradas',
  )
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  // Filters State
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('mes')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<string>('todas')
  const [selectedRecebimento, setSelectedRecebimento] = useState<string>('todos')
  const [selectedTipoDespesa, setSelectedTipoDespesa] = useState<string>('todos')
  const [selectedNfStatus, setSelectedNfStatus] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedResponsavel, setSelectedResponsavel] = useState<string>('todos')

  // Edit / Delete Modal State
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [editCapex, setEditCapex] = useState<CapexRow | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [txList, catList, sett, usrList] = await Promise.all([
        transactionService.getAll(),
        categoryService.getAll(),
        settingsService.get(),
        userService.getAll(),
      ])
      setTransactions(txList)
      setCategories(catList)
      setSettings(sett)
      setUsers(usrList)
    } catch (err) {
      console.error('Error loading planilhas data', err)
    } finally {
      setLoading(false)
    }
  }

  useRealtime('transactions', () => {
    loadData()
  })

  // Calculate Date Boundaries based on Period Preset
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
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      setStartDate(formatLocalDate(firstDay))
      setEndDate(formatLocalDate(lastDay))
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

  // Filtered Transactions with proper sorting (most recent first)
  const filteredTransactions = useMemo(() => {
    const filtered = transactions.filter((tx) => {
      // CAPEX nunca entra na planilha operacional (Entradas/Saídas)
      if (tx.tipo_fluxo === CAPEX_TIPO_FLUXO) return false

      // For saidas: use data_pagamento if present, else fallback to data
      // For entradas: use data (or data_pagamento if set)
      const txEffectiveDate = getTxDate(
        tx.tipo === 'saida' ? tx.data_pagamento || tx.data : tx.data || tx.data_pagamento,
      )

      // Date filter
      if (startDate && txEffectiveDate < startDate) return false
      if (endDate && txEffectiveDate > endDate) return false

      // Category filter
      if (selectedCategory !== 'todas' && tx.categoria !== selectedCategory) return false

      // Tipo Recebimento filter
      if (selectedRecebimento !== 'todos' && tx.tipo_recebimento !== selectedRecebimento)
        return false

      // Tipo Despesa filter
      if (selectedTipoDespesa !== 'todos' && tx.tipo_despesa !== selectedTipoDespesa) return false

      // NF Status filter
      if (selectedNfStatus === 'pendente' && tx.nf_status !== 'pendente') return false
      if (selectedNfStatus === 'emitida' && tx.nf_status !== 'emitida') return false

      // Responsável filter
      if (selectedResponsavel !== 'todos' && tx.created_by !== selectedResponsavel) return false

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const descMatch = tx.descricao?.toLowerCase().includes(q)
        const fonteMatch = tx.fonte_pagadora?.toLowerCase().includes(q)
        const nfMatch = tx.nf_numero?.toLowerCase().includes(q)
        const catName = categories.find((c) => c.id === tx.categoria)?.nome.toLowerCase()
        const catMatch = catName?.includes(q)
        if (!descMatch && !fonteMatch && !nfMatch && !catMatch) return false
      }

      return true
    })

    // Sort by effective date descending (most recent first), fallback to created
    return filtered.sort((a, b) => {
      const dateA = getTxDate(
        a.tipo === 'saida' ? a.data_pagamento || a.data : a.data || a.data_pagamento,
      )
      const dateB = getTxDate(
        b.tipo === 'saida' ? b.data_pagamento || b.data : b.data || b.data_pagamento,
      )
      if (dateA !== dateB) {
        return dateB.localeCompare(dateA) // Descending
      }
      return (b.created || '').localeCompare(a.created || '') // Descending by creation
    })
  }, [
    transactions,
    startDate,
    endDate,
    selectedCategory,
    selectedRecebimento,
    selectedTipoDespesa,
    selectedNfStatus,
    searchQuery,
    categories,
    selectedResponsavel,
  ])

  // Separate Entradas and Saidas
  const entradas = useMemo(
    () => filteredTransactions.filter((t) => t.tipo === 'entrada'),
    [filteredTransactions],
  )
  const saidas = useMemo(
    () => filteredTransactions.filter((t) => t.tipo === 'saida'),
    [filteredTransactions],
  )

  // Totals Calculation for active period
  const totalEntradas = useMemo(
    () => entradas.reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [entradas],
  )
  const totalSaidas = useMemo(
    () => saidas.reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [saidas],
  )

  // Saldo Inicial do período (all txs before startDate + settings base)
  const saldoInicialPeriodo = useMemo(() => {
    let base = settings?.saldo_inicial || 0
    if (!startDate) return base

    transactions.forEach((tx) => {
      if (tx.tipo_fluxo === CAPEX_TIPO_FLUXO) return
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

  const saldoAtualPeriodo = saldoInicialPeriodo + totalEntradas - totalSaidas

  // CAPEX — linhas, filtros e totais (fluxo separado, só Master)
  const capexTransactions = useMemo(
    () => transactions.filter((t) => t.tipo_fluxo === CAPEX_TIPO_FLUXO),
    [transactions],
  )

  const capexRows = useMemo(() => {
    if (!canCapex) return []
    const rows = buildCapexRows(capexTransactions).filter((row) => {
      if (startDate && row.data < startDate) return false
      if (endDate && row.data > endDate) return false
      if (
        selectedResponsavel !== 'todos' &&
        !capexTransactions.find((t) => t.id === row.id && t.created_by === selectedResponsavel)
      )
        return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          row.descricao.toLowerCase().includes(q) ||
          row.fornecedor.toLowerCase().includes(q) ||
          row.nf.toLowerCase().includes(q) ||
          row.categoria.toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
    return rows
  }, [capexTransactions, canCapex, startDate, endDate, selectedResponsavel, searchQuery])

  const capexTotal = useMemo(() => capexRows.reduce((acc, r) => acc + r.valor, 0), [capexRows])

  const clearFilters = () => {
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    setPeriodPreset('mes')
    setStartDate(formatLocalDate(firstDay))
    setEndDate(formatLocalDate(lastDay))
    setSelectedCategory('todas')
    setSelectedRecebimento('todos')
    setSelectedTipoDespesa('todos')
    setSelectedNfStatus('todos')
    setSearchQuery('')
    setSelectedResponsavel('todos')
  }

  const handleUpdateTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTx) return
    setSubmitting(true)
    try {
      const updateData: Partial<Transaction> = {
        descricao: editTx.descricao,
        valor: Number(editTx.valor),
        data: editTx.data,
        nf_status: editTx.nf_status,
        nf_numero: editTx.nf_numero,
      }
      if (editTx.tipo === 'saida') {
        updateData.data_pagamento = editTx.data_pagamento || editTx.data
      }
      await transactionService.update(editTx.id, updateData)
      toast({ title: 'Lançamento atualizado com sucesso!' })
      setEditTx(null)
      await loadData()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao atualizar lançamento', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTransaction = async () => {
    if (!deleteTx) return
    setSubmitting(true)
    try {
      await transactionService.delete(deleteTx.id)
      toast({ title: 'Lançamento excluído com sucesso!' })
      setDeleteTx(null)
      await loadData()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao excluir lançamento', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleExportExcel = () => {
    const entradasData = entradas.map((t) => ({
      Data: formatDateBR(t.data || t.data_pagamento || ''),
      Tipo: t.tipo_recebimento || '-',
      'Fonte Pagadora': t.fonte_pagadora || '-',
      Descrição: t.descricao,
      'Forma Pagamento': t.forma_pagamento || '-',
      'Valor (R$)': t.valor,
      'NF Necessária': t.nf_necessaria || '-',
      'Status NF': t.nf_status || '-',
      'Nº NF': t.nf_numero || '-',
      Responsável: t.expand?.created_by?.name || t.expand?.created_by?.email || '-',
    }))

    const saidasData = saidas.map((t) => {
      const catObj = categories.find((c) => c.id === t.categoria)
      return {
        'Data Pagto': formatDateBR(t.data_pagamento || t.data),
        Categoria: catObj?.nome || '-',
        Especificação: t.descricao,
        'Tipo Despesa': t.tipo_despesa || '-',
        Periodicidade: t.periodicidade || '-',
        Vencimento: t.data_vencimento ? formatDateBR(t.data_vencimento) : '-',
        'Valor (R$)': t.valor,
        'Status NF': t.nf_status || '-',
        'Nº NF': t.nf_numero || '-',
        Responsável: t.expand?.created_by?.name || t.expand?.created_by?.email || '-',
      }
    })

    const sheets: { name: string; data: Record<string, unknown>[] }[] = [
      { name: 'Entradas', data: entradasData },
      { name: 'Saídas', data: saidasData },
    ]
    if (canCapex) {
      sheets.push({
        name: 'Obras CAPEX',
        data: capexRows.map((r) => ({
          Data: formatDateBR(r.data),
          'Categoria de Investimento': r.categoria,
          Descrição: r.descricao,
          Fornecedor: r.fornecedor || '-',
          'Valor (R$)': r.valor,
          NF: r.nf || '-',
          Responsável: r.responsavel || '-',
        })),
      })
    }

    exportToExcel('DFC_Planilha_Caixa', sheets)

    toast({ title: 'Planilha exportada com sucesso (Excel)!' })
  }

  const handleExportPDF = () => {
    if (canCapex && activeTab === 'capex') {
      const headers = [
        'Data',
        'Categoria de Investimento',
        'Descrição',
        'Fornecedor',
        'Valor (R$)',
        'NF',
        'Responsável',
      ]
      const rows = capexRows.map((r) => [
        formatDateBR(r.data),
        r.categoria,
        r.descricao,
        r.fornecedor || '-',
        formatBRL(r.valor),
        r.nf || '-',
        r.responsavel || '-',
      ])
      exportToPDF('DFC_Obras_CAPEX', 'Planilha de Obras / CAPEX — Investimentos', headers, rows)
      toast({ title: 'Relatório em PDF gerado com sucesso!' })
      return
    }
    if (activeTab === 'entradas') {
      const headers = [
        'Data',
        'Tipo',
        'Fonte Pagadora',
        'Descrição',
        'Forma Pagto',
        'Valor (R$)',
        'Status NF',
        'Responsável',
      ]
      const rows = entradas.map((t) => [
        formatDateBR(t.data || t.data_pagamento || ''),
        t.tipo_recebimento || '-',
        t.fonte_pagadora || '-',
        t.descricao,
        t.forma_pagamento || '-',
        formatBRL(t.valor),
        t.nf_status || '-',
        t.expand?.created_by?.name || t.expand?.created_by?.email || '-',
      ])
      exportToPDF('DFC_Entradas', 'Planilha de Entradas de Caixa', headers, rows)
    } else {
      const headers = [
        'Data',
        'Categoria',
        'Especificação',
        'Tipo',
        'Vencimento',
        'Valor (R$)',
        'NF',
        'Responsável',
      ]
      const rows = saidas.map((t) => {
        const catObj = categories.find((c) => c.id === t.categoria)
        return [
          formatDateBR(t.data_pagamento || t.data),
          catObj?.nome || '-',
          t.descricao,
          t.tipo_despesa || '-',
          t.data_vencimento ? formatDateBR(t.data_vencimento) : '-',
          formatBRL(t.valor),
          t.nf_status || '-',
          t.expand?.created_by?.name || t.expand?.created_by?.email || '-',
        ]
      })
      exportToPDF('DFC_Saidas', 'Planilha de Saídas e Despesas', headers, rows)
    }

    toast({ title: 'Relatório em PDF gerado com sucesso!' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Controls & Exports */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Planilhas do Fluxo de Caixa</h2>
          <p className="text-xs text-slate-500">Visão tabular densa e detalhada de lançamentos.</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleExportExcel}
            variant="outline"
            size="sm"
            className="border-slate-200 hover:bg-slate-50 gap-1.5 text-slate-700"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Exportar Excel</span>
          </Button>

          <Button
            onClick={handleExportPDF}
            variant="outline"
            size="sm"
            className="border-slate-200 hover:bg-slate-50 gap-1.5 text-slate-700"
          >
            <FileText className="h-4 w-4 text-rose-600" />
            <span>Exportar PDF</span>
          </Button>
        </div>
      </div>

      {/* Balance Summary Cards - ocultos para perfil intermediário */}
      {role !== 'intermediate' && activeTab !== 'capex' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Saldo Inicial Período
              </span>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {formatBRL(saldoInicialPeriodo)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-emerald-50/30">
            <CardContent className="p-4">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                + Total Entradas
              </span>
              <div className="text-xl font-bold text-emerald-700 mt-1">
                {formatBRL(totalEntradas)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-rose-200 bg-rose-50/30">
            <CardContent className="p-4">
              <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">
                – Total Saídas
              </span>
              <div className="text-xl font-bold text-rose-700 mt-1">{formatBRL(totalSaidas)}</div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              'border-2',
              saldoAtualPeriodo >= 0
                ? 'border-emerald-500 bg-emerald-50/60'
                : 'border-rose-500 bg-rose-50/60',
            )}
          >
            <CardContent className="p-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                = Saldo Atual Período
              </span>
              <div
                className={cn(
                  'text-xl font-extrabold mt-1',
                  saldoAtualPeriodo >= 0 ? 'text-emerald-800' : 'text-rose-800',
                )}
              >
                {formatBRL(saldoAtualPeriodo)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Bar */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Pesquisar por descrição, pagador, nº NF..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            {/* Period Preset */}
            <Select value={periodPreset} onValueChange={(v) => setPeriodPreset(v as PeriodPreset)}>
              <SelectTrigger className="w-[160px] h-9 text-xs">
                <SelectValue placeholder="Período" />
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

            {/* Custom Date Inputs (De / Até) */}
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
              {(startDate || endDate) && periodPreset === 'custom' && (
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

            {/* Category Filter (somente abas operacionais) */}
            {activeTab !== 'capex' && (
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[160px] h-9 text-xs">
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
            )}

            {activeTab !== 'capex' && (
              <>
                {/* Tipo Recebimento */}
                <Select value={selectedRecebimento} onValueChange={setSelectedRecebimento}>
                  <SelectTrigger className="w-[140px] h-9 text-xs">
                    <SelectValue placeholder="Origem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todas Origens</SelectItem>
                    <SelectItem value="particular">Particular</SelectItem>
                    <SelectItem value="plano_saude">Plano de Saúde</SelectItem>
                    <SelectItem value="outros">Outros</SelectItem>
                  </SelectContent>
                </Select>

                {/* Tipo Despesa */}
                <Select value={selectedTipoDespesa} onValueChange={setSelectedTipoDespesa}>
                  <SelectTrigger className="w-[140px] h-9 text-xs">
                    <SelectValue placeholder="Tipo Despesa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Recorrente e Eventual</SelectItem>
                    <SelectItem value="recorrente">Recorrente</SelectItem>
                    <SelectItem value="eventual">Eventual</SelectItem>
                  </SelectContent>
                </Select>

                {/* Status NF */}
                <Select value={selectedNfStatus} onValueChange={setSelectedNfStatus}>
                  <SelectTrigger className="w-[130px] h-9 text-xs">
                    <SelectValue placeholder="Status NF" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos NF</SelectItem>
                    <SelectItem value="pendente">NF Pendente</SelectItem>
                    <SelectItem value="emitida">NF Emitida</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}

            {/* Responsável */}
            <Select value={selectedResponsavel} onValueChange={setSelectedResponsavel}>
              <SelectTrigger className="w-[160px] h-9 text-xs">
                <SelectValue placeholder="Responsável" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos Responsáveis</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name || u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-9 text-xs text-slate-500 hover:text-slate-900"
              title="Limpar todos os filtros e resetar para o mês atual"
            >
              <X className="h-3.5 w-3.5 mr-1" /> Limpar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Tables (Tabs: Entradas / Saídas / Obras-CAPEX) */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'entradas' | 'saidas' | 'capex')}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <TabsList className="bg-slate-100 p-1">
            <TabsTrigger
              value="entradas"
              className="text-xs font-semibold px-4 py-1.5 data-[state=active]:bg-white data-[state=active]:text-emerald-700"
            >
              Planilha de Entradas ({entradas.length})
            </TabsTrigger>
            <TabsTrigger
              value="saidas"
              className="text-xs font-semibold px-4 py-1.5 data-[state=active]:bg-white data-[state=active]:text-rose-700"
            >
              Planilha de Saídas ({saidas.length})
            </TabsTrigger>
            {canCapex && (
              <TabsTrigger
                value="capex"
                className="text-xs font-semibold px-4 py-1.5 data-[state=active]:bg-white data-[state=active]:text-amber-700"
              >
                Obras/CAPEX ({capexRows.length})
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {/* TAB ENTRADAS */}
        <TabsContent value="entradas" className="mt-4">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                    <th className="p-3">Data</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Fonte Pagadora</th>
                    <th className="p-3">Descrição</th>
                    <th className="p-3">Forma Pagto</th>
                    <th className="p-3 text-right">Valor</th>
                    <th className="p-3 text-center">Status NF</th>
                    <th className="p-3 text-center">Nº NF</th>
                    <th className="p-3">Responsável</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entradas.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-500">
                        Nenhuma entrada encontrada para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    entradas.map((t) => {
                      const isPendingNf = t.nf_status === 'pendente'
                      return (
                        <tr
                          key={t.id}
                          className={cn(
                            'hover:bg-emerald-50/50 transition-colors',
                            isPendingNf && 'bg-amber-50/50 font-medium',
                          )}
                        >
                          <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                            {formatDateBR(t.data_pagamento || t.data)}
                          </td>
                          <td className="p-3 capitalize text-slate-600">
                            {t.tipo_recebimento === 'plano_saude'
                              ? 'Plano de Saúde'
                              : t.tipo_recebimento || '-'}
                          </td>
                          <td className="p-3 font-semibold text-slate-800">
                            {t.fonte_pagadora || '-'}
                          </td>
                          <td className="p-3 text-slate-700 max-w-xs truncate">{t.descricao}</td>
                          <td className="p-3 text-slate-600 whitespace-nowrap">
                            {t.forma_pagamento || '-'}
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                            {formatBRL(t.valor)}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            {t.nf_status === 'pendente' && (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-300">
                                NF Pendente
                              </Badge>
                            )}
                            {t.nf_status === 'emitida' && (
                              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                                Emitida
                              </Badge>
                            )}
                            {(!t.nf_status || t.nf_status === 'nao_aplicavel') && (
                              <span className="text-slate-400 text-[11px]">-</span>
                            )}
                          </td>
                          <td className="p-3 text-center font-mono text-slate-600">
                            {t.nf_numero || '-'}
                          </td>
                          <td className="p-3 whitespace-nowrap text-slate-700">
                            {t.expand?.created_by?.name || t.expand?.created_by?.email || '-'}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditTx(t)}
                                className="h-7 w-7 text-slate-500 hover:text-emerald-600"
                                title="Editar Lançamento"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {canDelete && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteTx(t)}
                                  className="h-7 w-7 text-slate-500 hover:text-rose-600"
                                  title="Excluir Lançamento"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
                {role !== 'intermediate' && (
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                      <td colSpan={5} className="p-3 uppercase">
                        TOTAL DE ENTRADAS DO PERÍODO
                      </td>
                      <td className="p-3 text-right text-emerald-700 font-extrabold">
                        {formatBRL(totalEntradas)}
                      </td>
                      <td colSpan={4} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB SAÍDAS */}
        <TabsContent value="saidas" className="mt-4">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                    <th className="p-3">Data Pagto</th>
                    <th className="p-3">Categoria</th>
                    <th className="p-3">Especificação</th>
                    <th className="p-3">Tipo Despesa</th>
                    <th className="p-3">Recorrência</th>
                    <th className="p-3">Vencimento</th>
                    <th className="p-3 text-right">Valor</th>
                    <th className="p-3 text-center">NF</th>
                    <th className="p-3">Responsável</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {saidas.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-500">
                        Nenhuma saída encontrada para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    saidas.map((t) => {
                      const catObj = categories.find((c) => c.id === t.categoria)
                      return (
                        <tr key={t.id} className="hover:bg-rose-50/50 transition-colors">
                          <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                            {formatDateBR(t.data_pagamento || t.data)}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {catObj ? (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: catObj.cor || '#f43f5e' }}
                                />
                                {catObj.nome}
                              </span>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="p-3 text-slate-700 max-w-xs truncate">
                            {t.descricao}
                            {t.colaborador_nome && (
                              <span className="block text-[10px] text-purple-600 font-semibold">
                                {t.colaborador_nome} ({t.colaborador_cargo || 'Colaborador'})
                              </span>
                            )}
                          </td>
                          <td className="p-3 capitalize whitespace-nowrap">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] font-semibold',
                                t.tipo_despesa === 'recorrente'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-slate-50 text-slate-700 border-slate-200',
                              )}
                            >
                              {t.tipo_despesa || 'eventual'}
                            </Badge>
                          </td>
                          <td className="p-3 text-slate-600 whitespace-nowrap">
                            {t.periodicidade || '-'}
                          </td>
                          <td className="p-3 text-slate-600 whitespace-nowrap">
                            {t.data_vencimento ? formatDateBR(t.data_vencimento) : '-'}
                          </td>
                          <td className="p-3 text-right font-bold text-rose-700 whitespace-nowrap">
                            {formatBRL(t.valor)}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            {t.nf_status === 'emitida' && (
                              <Badge className="bg-emerald-100 text-emerald-800">Sim</Badge>
                            )}
                            {t.nf_status === 'pendente' && (
                              <Badge className="bg-amber-100 text-amber-800">Pendente</Badge>
                            )}
                            {(!t.nf_status || t.nf_status === 'nao_aplicavel') && (
                              <span className="text-slate-400">Não</span>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap text-slate-700">
                            {t.expand?.created_by?.name || t.expand?.created_by?.email || '-'}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditTx(t)}
                                className="h-7 w-7 text-slate-500 hover:text-emerald-600"
                                title="Editar Lançamento"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {canDelete && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteTx(t)}
                                  className="h-7 w-7 text-slate-500 hover:text-rose-600"
                                  title="Excluir Lançamento"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
                {role !== 'intermediate' && (
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                      <td colSpan={6} className="p-3 uppercase">
                        TOTAL DE SAÍDAS DO PERÍODO
                      </td>
                      <td className="p-3 text-right text-rose-700 font-extrabold">
                        {formatBRL(totalSaidas)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* TAB OBRAS/CAPEX (renderizada fora do Tabs p/ preservar os handlers das abas operacionais) */}
      {canCapex && activeTab === 'capex' && (
        <div className="mt-4">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-amber-50 text-amber-900 uppercase font-semibold text-[11px] border-b border-amber-200">
                    <th className="p-3">Data</th>
                    <th className="p-3">Categoria de Investimento</th>
                    <th className="p-3">Descrição</th>
                    <th className="p-3">Fornecedor</th>
                    <th className="p-3 text-right">Valor</th>
                    <th className="p-3 text-center">NF</th>
                    <th className="p-3">Responsável</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {capexRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        Nenhum lançamento de Obra/CAPEX no período. Use o Novo Lançamento &rarr;
                        "Saída de Dinheiro — Obra / CAPEX".
                      </td>
                    </tr>
                  ) : (
                    capexRows.map((r) => (
                      <tr key={r.id} className="hover:bg-amber-50/50 transition-colors">
                        <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                          {formatDateBR(r.data)}
                        </td>
                        <td className="p-3 font-semibold text-amber-800 whitespace-nowrap">
                          {r.categoria}
                        </td>
                        <td className="p-3 text-slate-700 max-w-xs truncate">{r.descricao}</td>
                        <td className="p-3 text-slate-600 whitespace-nowrap">
                          {r.fornecedor || '-'}
                        </td>
                        <td className="p-3 text-right font-bold text-amber-700 whitespace-nowrap">
                          {formatBRL(r.valor)}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-600">{r.nf || '-'}</td>
                        <td className="p-3 whitespace-nowrap text-slate-700">{r.responsavel}</td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditCapex(r)}
                              className="h-7 w-7 text-slate-500 hover:text-amber-600"
                              title="Editar Lançamento CAPEX"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setDeleteTx(capexTransactions.find((t) => t.id === r.id) || null)
                              }
                              className="h-7 w-7 text-slate-500 hover:text-rose-600"
                              title="Excluir Lançamento CAPEX"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-amber-50 font-bold text-amber-900 border-t-2 border-amber-300 text-xs">
                    <td colSpan={4} className="p-3 uppercase">
                      Total de Investimentos do Período
                    </td>
                    <td className="p-3 text-right text-amber-700 font-extrabold">
                      {formatBRL(capexTotal)}
                    </td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      <Dialog open={!!editTx} onOpenChange={(open) => !open && setEditTx(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Editar Lançamento
            </DialogTitle>
          </DialogHeader>
          {editTx && (
            <form onSubmit={handleUpdateTransaction} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Descrição</Label>
                <Input
                  value={editTx.descricao}
                  onChange={(e) => setEditTx({ ...editTx, descricao: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editTx.valor}
                    onChange={(e) => setEditTx({ ...editTx, valor: Number(e.target.value) })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    {editTx.tipo === 'saida' ? 'Data Pagamento / Lançamento' : 'Data'}
                  </Label>
                  <Input
                    type="date"
                    value={editTx.data?.split('T')[0] || ''}
                    onChange={(e) =>
                      setEditTx({
                        ...editTx,
                        data: e.target.value,
                        data_pagamento:
                          editTx.tipo === 'saida' ? e.target.value : editTx.data_pagamento,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Status NF</Label>
                  <Select
                    value={editTx.nf_status || 'nao_aplicavel'}
                    onValueChange={(v) => setEditTx({ ...editTx, nf_status: v as any })}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="emitida">Emitida</SelectItem>
                      <SelectItem value="nao_aplicavel">Não Aplicável</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nº da Nota Fiscal</Label>
                  <Input
                    value={editTx.nf_numero || ''}
                    onChange={(e) => setEditTx({ ...editTx, nf_numero: e.target.value })}
                    placeholder="Ex: NF-100"
                  />
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setEditTx(null)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#0a2540] hover:bg-[#071d33] text-white"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar Alterações'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <CapexEditDialog
        open={!!editCapex}
        onOpenChange={(open) => !open && setEditCapex(null)}
        row={editCapex}
        onSaved={async () => {
          setEditCapex(null)
          await loadData()
        }}
      />

      {/* DELETE CONFIRM MODAL */}
      <Dialog open={!!deleteTx} onOpenChange={(open) => !open && setDeleteTx(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              Excluir Lançamento
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Tem certeza que deseja excluir permanentemente este lançamento? Esta ação será
              registrada no log de auditoria.
            </DialogDescription>
          </DialogHeader>
          {deleteTx && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <p>
                <strong>Descrição:</strong> {deleteTx.descricao}
              </p>
              <p>
                <strong>Valor:</strong> {formatBRL(deleteTx.valor)}
              </p>
              <p>
                <strong>Data:</strong> {formatDateBR(deleteTx.data)}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTx(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteTransaction} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
