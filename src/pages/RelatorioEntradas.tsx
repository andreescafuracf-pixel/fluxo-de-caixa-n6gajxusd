import React, { useState, useEffect, useMemo } from 'react'
import { transactionService } from '@/services/api'
import { Transaction } from '@/types'
import { formatBRL, formatDateBR } from '@/hooks/use-current-balance'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/contexts/AuthContext'
import { exportToExcel, exportToPDF } from '@/lib/exportUtils'

import {
  Search,
  FileSpreadsheet,
  FileText,
  X,
  CheckCircle2,
  TrendingUp,
  HeartPulse,
  User2,
  PieChart as PieChartIcon,
  Percent,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

type PeriodPreset = 'dia' | 'semana' | 'mes' | 'ano' | 'custom' | 'todos'

export const RelatorioEntradas: React.FC = () => {
  const { toast } = useToast()
  const { role } = useAuth()

  // Intermediate profile: only particular entradas — never planos de saúde
  const lockedToParticular = role === 'intermediate'

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  // Filters State
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('mes')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [selectedOrigem, setSelectedOrigem] = useState<string>('todas')
  const [searchQuery, setSearchQuery] = useState<string>('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const list = await transactionService.getAll()
      setTransactions(list)
    } catch (err) {
      console.error('Error loading relatório de entradas', err)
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
      const todayStr = now.toISOString().split('T')[0]
      setStartDate(todayStr)
      setEndDate(todayStr)
    } else if (periodPreset === 'semana') {
      const first = now.getDate() - now.getDay() + 1 // Monday
      const monday = new Date(now.setDate(first))
      const sunday = new Date(now.setDate(monday.getDate() + 6))
      setStartDate(monday.toISOString().split('T')[0])
      setEndDate(sunday.toISOString().split('T')[0])
    } else if (periodPreset === 'mes') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      setStartDate(firstDay.toISOString().split('T')[0])
      setEndDate(lastDay.toISOString().split('T')[0])
    } else if (periodPreset === 'ano') {
      const firstDay = new Date(now.getFullYear(), 0, 1)
      const lastDay = new Date(now.getFullYear(), 11, 31)
      setStartDate(firstDay.toISOString().split('T')[0])
      setEndDate(lastDay.toISOString().split('T')[0])
    } else if (periodPreset === 'todos') {
      setStartDate('')
      setEndDate('')
    }
    // 'custom' preserves whatever the user typed in startDate/endDate
  }, [periodPreset])

  // Filtered Entradas (only tipo 'entrada'; intermediate locked to particular)
  const filteredEntradas = useMemo(() => {
    return transactions.filter((tx) => {
      if (tx.tipo !== 'entrada') return false
      if (lockedToParticular && tx.tipo_recebimento !== 'particular') return false

      // Date filter
      if (startDate && tx.data < startDate) return false
      if (endDate && tx.data > endDate) return false

      // Origem filter
      if (selectedOrigem !== 'todas' && tx.tipo_recebimento !== selectedOrigem) return false

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const descMatch = tx.descricao?.toLowerCase().includes(q)
        const fonteMatch = tx.fonte_pagadora?.toLowerCase().includes(q)
        const nfMatch = tx.nf_numero?.toLowerCase().includes(q)
        if (!descMatch && !fonteMatch && !nfMatch) return false
      }

      return true
    })
  }, [transactions, startDate, endDate, selectedOrigem, searchQuery, lockedToParticular])

  // Totals by origin
  const totalGeral = useMemo(
    () => filteredEntradas.reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [filteredEntradas],
  )
  const totalParticulares = useMemo(
    () =>
      filteredEntradas
        .filter((t) => t.tipo_recebimento === 'particular')
        .reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [filteredEntradas],
  )
  const totalPlanos = useMemo(
    () =>
      filteredEntradas
        .filter((t) => t.tipo_recebimento === 'plano_saude')
        .reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [filteredEntradas],
  )
  const totalOutros = useMemo(
    () =>
      filteredEntradas
        .filter((t) => t.tipo_recebimento === 'outros' || !t.tipo_recebimento)
        .reduce((acc, curr) => acc + Number(curr.valor || 0), 0),
    [filteredEntradas],
  )

  const pctParticulares = totalGeral > 0 ? (totalParticulares / totalGeral) * 100 : 0
  const pctPlanos = totalGeral > 0 ? (totalPlanos / totalGeral) * 100 : 0

  const clearFilters = () => {
    setPeriodPreset('mes')
    setSelectedOrigem('todas')
    setSearchQuery('')
  }

  const handleExportExcel = () => {
    const data = filteredEntradas.map((t) => ({
      Data: formatDateBR(t.data),
      Descrição: t.descricao,
      Origem: t.fonte_pagadora || '-',
      'Tipo de Entrada':
        t.tipo_recebimento === 'plano_saude'
          ? 'Plano de Saúde'
          : t.tipo_recebimento === 'particular'
            ? 'Particular'
            : t.tipo_recebimento === 'outros'
              ? 'Outros'
              : '-',
      Convênio: t.tipo_recebimento === 'plano_saude' ? t.fonte_pagadora || '-' : '-',
      'Forma de Pagamento': t.forma_pagamento || '-',
      'Valor (R$)': t.valor,
    }))

    exportToExcel('DFC_Relatorio_Entradas', [{ name: 'Entradas', data }])

    toast({ title: 'Relatório exportado com sucesso (Excel)!' })
  }

  const handleExportPDF = () => {
    const headers = [
      'Data',
      'Descrição',
      'Origem',
      'Tipo de Entrada',
      'Convênio',
      'Forma Pagto',
      'Valor (R$)',
    ]
    const rows = filteredEntradas.map((t) => [
      formatDateBR(t.data),
      t.descricao,
      t.fonte_pagadora || '-',
      t.tipo_recebimento === 'plano_saude'
        ? 'Plano de Saúde'
        : t.tipo_recebimento === 'particular'
          ? 'Particular'
          : t.tipo_recebimento === 'outros'
            ? 'Outros'
            : '-',
      t.tipo_recebimento === 'plano_saude' ? t.fonte_pagadora || '-' : '-',
      t.forma_pagamento || '-',
      formatBRL(t.valor),
    ])

    exportToPDF(
      'DFC_Relatorio_Entradas',
      lockedToParticular
        ? 'Relatório de Entradas Particulares'
        : 'Relatório de Entradas de Valores',
      headers,
      rows,
    )

    toast({ title: 'Relatório em PDF gerado com sucesso!' })
  }

  return (
    <div className="space-y-6">
      {/* Top Controls & Exports */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {lockedToParticular ? 'Relatório de Entradas Particulares' : 'Relatório de Entradas'}
          </h2>
          <p className="text-xs text-slate-500">
            {lockedToParticular
              ? 'Recebimentos de pacientes particulares no período selecionado.'
              : 'Entradas de valores separadas por Planos de Saúde e Particulares.'}
          </p>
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

      {/* Totais no Topo — cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Geral */}
        <Card className="border-cyan-200 bg-cyan-50/40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Total Geral de Entradas
              </span>
              <TrendingUp className="h-5 w-5 text-cyan-700" />
            </div>
            <div className="text-2xl font-black text-[#0a2540] mt-2">{formatBRL(totalGeral)}</div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Acumulado no período selecionado
            </span>
          </CardContent>
        </Card>

        {/* Total Planos de Saúde — hidden for intermediate */}
        {!lockedToParticular && (
          <Card className="border-[#0a2540]/20 bg-slate-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Entradas de Planos de Saúde
                </span>
                <HeartPulse className="h-5 w-5 text-[#0a2540]" />
              </div>
              <div className="text-2xl font-extrabold text-[#0a2540] mt-2">
                {formatBRL(totalPlanos)}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Participação: {pctPlanos.toFixed(1)}% do total
              </span>
            </CardContent>
          </Card>
        )}

        {/* Total Particulares */}
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                Entradas Particulares
              </span>
              <User2 className="h-5 w-5 text-emerald-700" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-2">
              {formatBRL(totalParticulares)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Participação: {pctParticulares.toFixed(1)}% do total
            </span>
          </CardContent>
        </Card>

        {/* Percentual / Composição */}
        {!lockedToParticular && (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Composição da Receita
                </span>
                <PieChartIcon className="h-5 w-5 text-cyan-700" />
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Particulares
                  </span>
                  <span className="font-bold text-emerald-700">{pctParticulares.toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-[#0a2540]" />
                    Planos
                  </span>
                  <span className="font-bold text-[#0a2540]">{pctPlanos.toFixed(1)}%</span>
                </div>
                {totalOutros > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      Outros
                    </span>
                    <span className="font-bold text-slate-600">
                      {totalGeral > 0 ? ((totalOutros / totalGeral) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Para intermediário: card de % particulares */}
        {lockedToParticular && (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Participação no Total
                </span>
                <Percent className="h-5 w-5 text-emerald-700" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-2">
                {pctParticulares.toFixed(1)}%
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Da receita total no período
              </span>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Pesquisar por descrição, origem, nº NF..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            {/* Period Preset */}
            <Select value={periodPreset} onValueChange={(v) => setPeriodPreset(v as PeriodPreset)}>
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dia">Hoje</SelectItem>
                <SelectItem value="semana">Esta Semana</SelectItem>
                <SelectItem value="mes">Este Mês</SelectItem>
                <SelectItem value="ano">Este Ano</SelectItem>
                <SelectItem value="custom">Personalizado</SelectItem>
                <SelectItem value="todos">Todo o Histórico</SelectItem>
              </SelectContent>
            </Select>

            {/* Custom Date Range — only when 'custom' */}
            {periodPreset === 'custom' && (
              <>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-[150px] h-9 text-xs"
                />
                <span className="text-xs text-slate-400">até</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-[150px] h-9 text-xs"
                />
              </>
            )}

            {/* Origem filter — hidden for intermediate (locked to particular) */}
            {!lockedToParticular && (
              <Select value={selectedOrigem} onValueChange={setSelectedOrigem}>
                <SelectTrigger className="w-[180px] h-9 text-xs">
                  <SelectValue placeholder="Origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as Origens</SelectItem>
                  <SelectItem value="particular">Particular</SelectItem>
                  <SelectItem value="plano_saude">Plano de Saúde</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-9 text-xs text-slate-500 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5 mr-1" /> Limpar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                <th className="p-3">Data</th>
                <th className="p-3">Descrição / Identificação</th>
                <th className="p-3">Origem do Recebimento</th>
                <th className="p-3">Tipo de Entrada</th>
                <th className="p-3">Convênio</th>
                <th className="p-3">Forma de Pagamento</th>
                <th className="p-3 text-right">Valor Recebido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Carregando entradas...
                  </td>
                </tr>
              ) : filteredEntradas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Nenhuma entrada encontrada para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredEntradas.map((t) => {
                  const isParticular = t.tipo_recebimento === 'particular'
                  const isPlano = t.tipo_recebimento === 'plano_saude'
                  return (
                    <tr
                      key={t.id}
                      className={cn(
                        'hover:bg-emerald-50/40 transition-colors',
                        isPlano && 'bg-slate-50/40',
                      )}
                    >
                      <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                        {formatDateBR(t.data)}
                      </td>
                      <td className="p-3 text-slate-700 max-w-xs truncate">{t.descricao}</td>
                      <td className="p-3 font-semibold text-slate-800">
                        {t.fonte_pagadora || '-'}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {isParticular && (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                            Particular
                          </Badge>
                        )}
                        {isPlano && (
                          <Badge className="bg-[#0a2540] text-white border-[#0a2540]">
                            Plano de Saúde
                          </Badge>
                        )}
                        {!isParticular && !isPlano && (
                          <Badge className="bg-slate-100 text-slate-700 border-slate-300">
                            Outros
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {isPlano ? t.fonte_pagadora || '-' : '-'}
                      </td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {t.forma_pagamento || '-'}
                      </td>
                      <td className="p-3 text-right font-bold text-emerald-700 whitespace-nowrap">
                        {formatBRL(t.valor)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300 text-xs">
                <td colSpan={6} className="p-3 uppercase">
                  Total Acumulado no Período
                </td>
                <td className="p-3 text-right text-emerald-700 font-extrabold">
                  {formatBRL(totalGeral)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Aviso para intermediário */}
      {lockedToParticular && (
        <div className="flex items-start gap-2 bg-cyan-50/70 border border-cyan-100 rounded-lg p-3">
          <CheckCircle2 className="h-4 w-4 text-cyan-700 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-600">
            Seu perfil (Intermediário) tem acesso apenas ao relatório de entradas particulares.
            Recebimentos de planos de saúde, saídas e despesas são restritos a administradores.
          </p>
        </div>
      )}
    </div>
  )
}
