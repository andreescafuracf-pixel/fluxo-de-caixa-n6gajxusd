import React, { useState, useEffect } from 'react'
import { transactionService } from '@/services/api'
import { Transaction } from '@/types'
import { formatBRL, formatDateBR } from '@/hooks/use-current-balance'
import { useRealtime } from '@/hooks/use-realtime'

import { FileCheck, Search, CheckCircle, AlertCircle, Clock, Loader2 } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'

export const PendenciasNF: React.FC = () => {
  const { toast } = useToast()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('pendente') // "pendente" | "emitida" | "todos"
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Modal Mark as Issued
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null)
  const [nfNumero, setNfNumero] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const list = await transactionService.getAll()
      setTransactions(list)
    } catch (err) {
      console.error('Error loading pendencias NF', err)
    } finally {
      setLoading(false)
    }
  }

  useRealtime('transactions', () => {
    loadData()
  })

  // Filter only transactions that need NF (or already have NF status)
  const nfTransactions = transactions.filter((tx) => {
    const requiresNf =
      tx.nf_necessaria === 'sim' || tx.nf_status === 'pendente' || tx.nf_status === 'emitida'
    if (!requiresNf) return false

    if (statusFilter === 'pendente' && tx.nf_status !== 'pendente') return false
    if (statusFilter === 'emitida' && tx.nf_status !== 'emitida') return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const descMatch = tx.descricao?.toLowerCase().includes(q)
      const fonteMatch = tx.fonte_pagadora?.toLowerCase().includes(q)
      const numMatch = tx.nf_numero?.toLowerCase().includes(q)
      if (!descMatch && !fonteMatch && !numMatch) return false
    }

    return true
  })

  const handleOpenEmitir = (tx: Transaction) => {
    setSelectedTx(tx)
    setNfNumero(tx.nf_numero || '')
  }

  const handleConfirmEmitida = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx) return

    setSubmitting(true)
    try {
      await transactionService.update(selectedTx.id, {
        nf_status: 'emitida',
        nf_numero: nfNumero.trim() || undefined,
      })

      toast({
        title: 'Nota Fiscal registrada com sucesso!',
        description: `O lançamento "${selectedTx.descricao}" foi marcado como Emitido.`,
      })

      setSelectedTx(null)
      setNfNumero('')
      await loadData()
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao atualizar status da NF',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const totalPendentes = transactions.filter((t) => t.nf_status === 'pendente').length
  const totalEmitidas = transactions.filter((t) => t.nf_status === 'emitida').length

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pendências de Nota Fiscal</h2>
          <p className="text-xs text-slate-500">
            Controle e emissão de notas fiscais relativas às entradas e saídas de caixa.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="bg-amber-50 text-amber-800 border-amber-300 px-3 py-1 font-semibold text-xs gap-1.5"
          >
            <Clock className="h-3.5 w-3.5" />
            {totalPendentes} Pendentes
          </Badge>
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-800 border-emerald-300 px-3 py-1 font-semibold text-xs gap-1.5"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            {totalEmitidas} Emitidas
          </Badge>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Pesquisar por cliente, fonte pagadora ou descrição..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendente">Apenas Pendentes</SelectItem>
              <SelectItem value="emitida">Apenas Emitidas</SelectItem>
              <SelectItem value="todos">Todas (Histórico)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                <th className="p-3">Data</th>
                <th className="p-3">Cliente / Fonte Pagadora</th>
                <th className="p-3">Descrição do Lançamento</th>
                <th className="p-3 text-right">Valor</th>
                <th className="p-3 text-center">Status NF</th>
                <th className="p-3 text-center">Nº Nota Fiscal</th>
                <th className="p-3 text-center">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {nfTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Nenhuma pendência de Nota Fiscal encontrada para esta busca.
                  </td>
                </tr>
              ) : (
                nfTransactions.map((t) => {
                  const isPendente = t.nf_status === 'pendente'
                  return (
                    <tr
                      key={t.id}
                      className={
                        isPendente
                          ? 'bg-amber-50/50 hover:bg-amber-100/50 transition-colors'
                          : 'hover:bg-slate-50 transition-colors'
                      }
                    >
                      <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                        {formatDateBR(t.data)}
                      </td>
                      <td className="p-3 font-semibold text-slate-800">
                        {t.fonte_pagadora || '-'}
                      </td>
                      <td className="p-3 text-slate-700 max-w-xs truncate">{t.descricao}</td>
                      <td className="p-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatBRL(t.valor)}
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        {isPendente ? (
                          <Badge className="bg-amber-100 text-amber-800 border-amber-300">
                            Pendente
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                            Emitida
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-center font-mono font-medium text-slate-700">
                        {t.nf_numero || '-'}
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        {isPendente ? (
                          <Button
                            size="sm"
                            onClick={() => handleOpenEmitir(t)}
                            className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-1.5 shadow-sm"
                          >
                            <FileCheck className="h-3.5 w-3.5" />
                            <span>Marcar como Emitida</span>
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEmitir(t)}
                            className="h-8 text-xs text-slate-500 hover:text-slate-900"
                          >
                            Editar Nº NF
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL MARCAR COMO EMITIDA */}
      <Dialog open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-emerald-600" />
              Confirmar Emissão de Nota Fiscal
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Atualize o status deste lançamento para "Emitida". Opcionalmente, informe o número da
              Nota Fiscal.
            </DialogDescription>
          </DialogHeader>

          {selectedTx && (
            <form onSubmit={handleConfirmEmitida} className="space-y-4 py-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <p>
                  <strong>Descrição:</strong> {selectedTx.descricao}
                </p>
                <p>
                  <strong>Cliente / Pagador:</strong> {selectedTx.fonte_pagadora || '-'}
                </p>
                <p>
                  <strong>Valor:</strong> {formatBRL(selectedTx.valor)}
                </p>
                <p>
                  <strong>Data:</strong> {formatDateBR(selectedTx.data)}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="nf-num-dialog" className="text-xs font-semibold text-slate-700">
                  Número da Nota Fiscal (Opcional)
                </Label>
                <Input
                  id="nf-num-dialog"
                  placeholder="Ex: NF-2025-099"
                  value={nfNumero}
                  onChange={(e) => setNfNumero(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setSelectedTx(null)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar Emissão'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
