import React, { useState, useEffect, useMemo } from 'react'
import { transactionService, categoryService, settingsService } from '@/services/api'
import { Transaction, ExpenseCategory, Settings } from '@/types'
import { formatBRL, formatDateBR } from '@/hooks/use-current-balance'
import { exportToExcel, exportToPDF } from '@/lib/exportUtils'

import {
  FileText,
  Calendar,
  Download,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Building2,
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'

export const RelatorioSemanal: React.FC = () => {
  const { toast } = useToast()

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  // Default week selection: Current Monday to Sunday (in local time)
  const [startDate, setStartDate] = useState<string>(() => {
    const now = new Date()
    const currentDay = now.getDay()
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday)
    const y = monday.getFullYear()
    const m = String(monday.getMonth() + 1).padStart(2, '0')
    const d = String(monday.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  })

  const [endDate, setEndDate] = useState<string>(() => {
    const now = new Date()
    const currentDay = now.getDay()
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + 6)
    const y = sunday.getFullYear()
    const m = String(sunday.getMonth() + 1).padStart(2, '0')
    const d = String(sunday.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  })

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
      console.error('Error loading relatorio semanal', err)
    } finally {
      setLoading(false)
    }
  }

  // Helper function to extract YYYY-MM-DD from date or ISO string
  const getTxDate = (dateVal?: string) => {
    if (!dateVal) return ''
    return dateVal.split('T')[0]
  }

  // Filter Transactions for selected week
  const weekTxs = useMemo(() => {
    return transactions.filter((t) => {
      const txDate = getTxDate(t.data_pagamento || t.data)
      return txDate >= startDate && txDate <= endDate
    })
  }, [transactions, startDate, endDate])

  const entradasWeek = useMemo(() => weekTxs.filter((t) => t.tipo === 'entrada'), [weekTxs])
  const saidasWeek = useMemo(() => weekTxs.filter((t) => t.tipo === 'saida'), [weekTxs])

  const totalEntradas = useMemo(
    () => entradasWeek.reduce((a, b) => a + Number(b.valor || 0), 0),
    [entradasWeek],
  )
  const totalSaidas = useMemo(
    () => saidasWeek.reduce((a, b) => a + Number(b.valor || 0), 0),
    [saidasWeek],
  )
  const resultadoSemanal = totalEntradas - totalSaidas

  // Sub-breakdown Entradas
  const entradasParticular = useMemo(
    () =>
      entradasWeek
        .filter((t) => t.tipo_recebimento === 'particular')
        .reduce((a, b) => a + Number(b.valor || 0), 0),
    [entradasWeek],
  )
  const entradasPlano = useMemo(
    () =>
      entradasWeek
        .filter((t) => t.tipo_recebimento === 'plano_saude')
        .reduce((a, b) => a + Number(b.valor || 0), 0),
    [entradasWeek],
  )
  const entradasOutros = useMemo(
    () =>
      entradasWeek
        .filter((t) => t.tipo_recebimento === 'outros')
        .reduce((a, b) => a + Number(b.valor || 0), 0),
    [entradasWeek],
  )

  // Sub-breakdown Saídas by Category
  const saiaByCat = useMemo(() => {
    const map: Record<string, number> = {}
    saidasWeek.forEach((t) => {
      const catObj = categories.find((c) => c.id === t.categoria)
      const name = catObj ? catObj.nome : 'Outros'
      map[name] = (map[name] || 0) + Number(t.valor || 0)
    })
    return Object.entries(map)
      .map(([categoria, valor]) => ({
        categoria,
        valor,
        percentual: totalSaidas > 0 ? (valor / totalSaidas) * 100 : 0,
      }))
      .sort((a, b) => b.valor - a.valor)
  }, [saidasWeek, categories, totalSaidas])

  // Saldo Inicial e Final da semana
  const saldoInicialSemana = useMemo(() => {
    let base = settings?.saldo_inicial || 0
    if (!startDate) return base
    transactions.forEach((tx) => {
      const txDate = getTxDate(tx.data_pagamento || tx.data)
      if (txDate < startDate) {
        if (tx.tipo === 'entrada') base += Number(tx.valor || 0)
        if (tx.tipo === 'saida') base -= Number(tx.valor || 0)
      }
    })
    return base
  }, [settings, transactions, startDate])

  const saldoFinalSemana = saldoInicialSemana + resultadoSemanal

  // NF Pendentes na semana
  const nfPendentesSemana = useMemo(
    () => weekTxs.filter((t) => t.nf_status === 'pendente').length,
    [weekTxs],
  )

  const handleExportPDF = () => {
    const headers = ['Categoria / Origem', 'Tipo Lançamento', 'Valor Total (R$)']
    const rows = [
      ['Particulares', 'Entrada', formatBRL(entradasParticular)],
      ['Planos de Saúde', 'Entrada', formatBRL(entradasPlano)],
      ['Outras Entradas', 'Entrada', formatBRL(entradasOutros)],
      ...saiaByCat.map((c) => [c.categoria, 'Saída / Despesa', formatBRL(c.valor)]),
    ]

    exportToPDF(
      `Relatorio_Semanal_${startDate}_a_${endDate}`,
      `Relatório Semanal para Sócios (${formatDateBR(startDate)} a ${formatDateBR(endDate)})`,
      headers,
      rows,
    )
    toast({ title: 'Relatório em PDF gerado com sucesso!' })
  }

  const handleExportExcel = () => {
    const resumoData = [
      { Métrica: 'Saldo Inicial da Semana', Valor: saldoInicialSemana },
      { Métrica: 'Total de Entradas', Valor: totalEntradas },
      { Métrica: 'Total de Saídas', Valor: totalSaidas },
      { Métrica: 'Resultado Financeiro da Semana', Valor: resultadoSemanal },
      { Métrica: 'Saldo Final da Semana', Valor: saldoFinalSemana },
    ]

    const entradasData = entradasWeek.map((t) => ({
      Data: formatDateBR(t.data),
      Tipo: t.tipo_recebimento,
      Fonte: t.fonte_pagadora,
      Descrição: t.descricao,
      Valor: t.valor,
    }))

    const saidasData = saidasWeek.map((t) => ({
      'Data Pagto': formatDateBR(t.data_pagamento || t.data),
      Categoria: categories.find((c) => c.id === t.categoria)?.nome || 'Outros',
      Especificação: t.descricao,
      Valor: t.valor,
    }))

    exportToExcel(`Relatorio_Semanal_${startDate}_a_${endDate}`, [
      { name: 'Resumo', data: resumoData },
      { name: 'Entradas', data: entradasData },
      { name: 'Saídas', data: saidasData },
    ])

    toast({ title: 'Relatório exportado para Excel com sucesso!' })
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Relatório Semanal para Sócios</h2>
          <p className="text-xs text-slate-500">
            Resumo consolidado e pronto para envio à diretoria e sócios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label className="text-xs font-semibold text-slate-600">De:</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 text-xs w-[130px]"
            />
            <Label className="text-xs font-semibold text-slate-600">Até:</Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 text-xs w-[130px]"
            />
          </div>

          <Button
            onClick={handleExportExcel}
            variant="outline"
            size="sm"
            className="border-slate-200 hover:bg-slate-50 gap-1.5 text-slate-700"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Excel</span>
          </Button>

          <Button
            onClick={handleExportPDF}
            variant="outline"
            size="sm"
            className="border-slate-200 hover:bg-slate-50 gap-1.5 text-slate-700"
          >
            <FileText className="h-4 w-4 text-rose-600" />
            <span>PDF</span>
          </Button>
        </div>
      </div>

      {/* REPORT DOCUMENT PREVIEW */}
      <div className="mx-auto max-w-4xl bg-white border border-slate-200 rounded-2xl p-8 shadow-md space-y-8">
        {/* Document Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0a2540] text-white shadow-md">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                Clínica &amp; Empresa DFC
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Relatório de Gestão Financeira Semanal
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
              Semana: {formatDateBR(startDate)} a {formatDateBR(endDate)}
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Gerado em: {new Date().toLocaleDateString('pt-BR')}
            </p>
          </div>
        </div>

        {/* 1. Resumo Financeiro Executivo */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-l-4 border-emerald-600 pl-2">
            1. Resumo Financeiro Executivo
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 block">Saldo Inicial</span>
              <span className="text-sm font-bold text-slate-900">
                {formatBRL(saldoInicialSemana)}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200">
              <span className="text-[11px] font-semibold text-emerald-700 block">+ Entradas</span>
              <span className="text-sm font-bold text-emerald-800">{formatBRL(totalEntradas)}</span>
            </div>

            <div className="p-3 rounded-lg bg-rose-50/50 border border-rose-200">
              <span className="text-[11px] font-semibold text-rose-700 block">– Saídas</span>
              <span className="text-sm font-bold text-rose-800">{formatBRL(totalSaidas)}</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-100 border border-slate-300">
              <span className="text-[11px] font-semibold text-slate-700 block">Resultado</span>
              <span
                className={`text-sm font-bold ${resultadoSemanal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
              >
                {formatBRL(resultadoSemanal)}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-100/70 border border-emerald-300">
              <span className="text-[11px] font-bold text-emerald-900 block">= Saldo Final</span>
              <span className="text-sm font-black text-emerald-950">
                {formatBRL(saldoFinalSemana)}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Composição das Entradas */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-l-4 border-emerald-600 pl-2">
            2. Composição das Entradas (Recebimentos)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
              <span className="text-xs text-slate-500 font-medium">Particulares</span>
              <div className="text-lg font-bold text-emerald-700">
                {formatBRL(entradasParticular)}
              </div>
              <span className="text-[10px] text-slate-400">
                {totalEntradas > 0 ? ((entradasParticular / totalEntradas) * 100).toFixed(1) : 0}%
                do total recebido
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
              <span className="text-xs text-slate-500 font-medium">
                Planos de Saúde / Convênios
              </span>
              <div className="text-lg font-bold text-blue-700">{formatBRL(entradasPlano)}</div>
              <span className="text-[10px] text-slate-400">
                {totalEntradas > 0 ? ((entradasPlano / totalEntradas) * 100).toFixed(1) : 0}% do
                total recebido
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1">
              <span className="text-xs text-slate-500 font-medium">Outras Entradas</span>
              <div className="text-lg font-bold text-purple-700">{formatBRL(entradasOutros)}</div>
              <span className="text-[10px] text-slate-400">
                {totalEntradas > 0 ? ((entradasOutros / totalEntradas) * 100).toFixed(1) : 0}% do
                total recebido
              </span>
            </div>
          </div>
        </div>

        {/* 3. Despesas por Categoria */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-l-4 border-rose-600 pl-2">
            3. Principais Despesas por Categoria
          </h3>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px]">
                  <th className="p-3">Categoria de Despesa</th>
                  <th className="p-3 text-right">Valor Total (R$)</th>
                  <th className="p-3 text-right">% do Total de Saídas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {saiaByCat.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-500">
                      Nenhuma saída registrada nesta semana.
                    </td>
                  </tr>
                ) : (
                  saiaByCat.map((item) => (
                    <tr key={item.categoria} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-800">{item.categoria}</td>
                      <td className="p-3 text-right font-bold text-rose-700">
                        {formatBRL(item.valor)}
                      </td>
                      <td className="p-3 text-right text-slate-600 font-mono">
                        {item.percentual.toFixed(1)}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. Observações e Alertas Semanais */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 border-l-4 border-amber-500 pl-2">
            4. Observações e Alertas da Gestão
          </h3>

          <div className="rounded-xl bg-amber-50/50 border border-amber-200 p-4 space-y-2 text-xs text-amber-900">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              Notas Fiscais Pendentes na Semana: {nfPendentesSemana} lançamentos.
            </p>
            <p>
              • O resultado financeiro da semana foi{' '}
              {resultadoSemanal >= 0 ? 'positivo' : 'negativo'} em{' '}
              {formatBRL(Math.abs(resultadoSemanal))}.
            </p>
            <p>
              • Saldo em caixa projetado e acumulado até o momento: {formatBRL(saldoFinalSemana)}.
            </p>
          </div>
        </div>

        {/* Signatures Area */}
        <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-center text-xs text-slate-500">
          <div>
            <div className="border-b border-slate-300 mb-2 w-48 mx-auto" />
            <p className="font-semibold text-slate-800">Diretoria Financeira</p>
            <p className="text-[10px]">DFC — Fluxo de Caixa</p>
          </div>
          <div>
            <div className="border-b border-slate-300 mb-2 w-48 mx-auto" />
            <p className="font-semibold text-slate-800">Conselho de Sócios</p>
            <p className="text-[10px]">Aprovação e Recebimento</p>
          </div>
        </div>
      </div>
    </div>
  )
}
