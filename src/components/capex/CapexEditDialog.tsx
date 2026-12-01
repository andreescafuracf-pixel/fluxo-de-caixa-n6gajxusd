import React, { useState, useEffect } from 'react'
import { Transaction } from '@/types'
import { CapexRow } from '@/lib/capex'
import { CAPEX_CATEGORIAS, CAPEX_TIPO_FLUXO } from '@/lib/capexConstants'
import { transactionService } from '@/services/api'
import { useToast } from '@/hooks/use-toast'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'

interface CapexEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: CapexRow | null
  onSaved: () => void
}

/** Edição de um lançamento CAPEX — restrito ao papel master. */
export const CapexEditDialog: React.FC<CapexEditDialogProps> = ({
  open,
  onOpenChange,
  row,
  onSaved,
}) => {
  const { toast } = useToast()
  const [tx, setTx] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [categoria, setCategoria] = useState<string>('Outros')
  const [descricao, setDescricao] = useState('')
  const [fornecedor, setFornecedor] = useState('')
  const [valor, setValor] = useState('')
  const [data, setData] = useState('')
  const [formaPagamento, setFormaPagamento] = useState('')
  const [nfStatus, setNfStatus] = useState<'sim' | 'nao' | 'pendente'>('nao')
  const [nfNumero, setNfNumero] = useState('')

  useEffect(() => {
    if (!open || !row) return
    setLoading(true)
    transactionService
      .getById(row.id)
      .then((t) => {
        setTx(t)
        setCategoria(t.capex_categoria || 'Outros')
        setDescricao(t.descricao || '')
        setFornecedor(t.fonte_pagadora || '')
        setValor(String(t.valor ?? ''))
        setData(t.data_pagamento || t.data || '')
        setFormaPagamento(t.forma_pagamento || '')
        setNfStatus(
          t.nf_status === 'emitida' ? 'sim' : t.nf_status === 'pendente' ? 'pendente' : 'nao',
        )
        setNfNumero(t.nf_numero || '')
      })
      .catch(() => {
        toast({ title: 'Erro ao carregar lançamento CAPEX', variant: 'destructive' })
        onOpenChange(false)
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row?.id])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tx) return
    setSaving(true)
    try {
      const nfNecessaria = nfStatus === 'nao' ? 'nao' : 'sim'
      await transactionService.update(tx.id, {
        capex_categoria: categoria,
        descricao,
        fonte_pagadora: fornecedor,
        valor: Number(valor),
        data: data,
        data_pagamento: data,
        forma_pagamento: (formaPagamento || undefined) as Transaction['forma_pagamento'],
        nf_necessaria: nfNecessaria,
        nf_status:
          nfStatus === 'sim' ? 'emitida' : nfStatus === 'pendente' ? 'pendente' : 'nao_aplicavel',
        nf_numero: nfNumero || undefined,
        tipo_fluxo: CAPEX_TIPO_FLUXO,
      })
      toast({ title: 'Lançamento CAPEX atualizado com sucesso!' })
      onOpenChange(false)
      onSaved()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao atualizar lançamento CAPEX', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Lançamento CAPEX</DialogTitle>
          <DialogDescription>
            Altere os dados do investimento/obra. O lançamento continua fora do fluxo operacional
            (Entradas/Saídas) e do saldo.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="capex-edit-cat" className="text-xs font-semibold text-slate-700">
                Categoria de Obra/Investimento <span className="text-rose-500">*</span>
              </Label>
              <Select value={categoria} onValueChange={setCategoria} required>
                <SelectTrigger id="capex-edit-cat" className="h-10 text-sm">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {CAPEX_CATEGORIAS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="capex-edit-desc" className="text-xs font-semibold text-slate-700">
                Descrição / Identificação da Obra <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="capex-edit-desc"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                required
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="capex-edit-forn" className="text-xs font-semibold text-slate-700">
                Fornecedor (opcional)
              </Label>
              <Input
                id="capex-edit-forn"
                value={fornecedor}
                onChange={(e) => setFornecedor(e.target.value)}
                className="h-10 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-valor" className="text-xs font-semibold text-slate-700">
                  Valor (R$) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="capex-edit-valor"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  required
                  className="h-10 text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-data" className="text-xs font-semibold text-slate-700">
                  Data do Desembolso <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="capex-edit-data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                  className="h-10 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="capex-edit-forma" className="text-xs font-semibold text-slate-700">
                Forma de Pagamento
              </Label>
              <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                <SelectTrigger id="capex-edit-forma" className="h-10 text-sm">
                  <SelectValue placeholder="Selecione a forma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="Cartão de crédito">Cartão de Crédito</SelectItem>
                  <SelectItem value="Cartão de débito">Cartão de Débito</SelectItem>
                  <SelectItem value="Transferência bancária">Transferência Bancária</SelectItem>
                  <SelectItem value="Boleto">Boleto Bancário</SelectItem>
                  <SelectItem value="Outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
              <Label className="text-xs font-bold text-amber-900">Nota Fiscal — Possui NF?</Label>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ['sim', 'Sim'],
                    ['nao', 'Não'],
                    ['pendente', 'Pendente'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setNfStatus(value)}
                    className={`rounded-lg border-2 p-2 text-xs font-medium transition-colors ${
                      nfStatus === value
                        ? 'border-amber-500 bg-amber-100 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {nfStatus === 'sim' && (
                <div className="pt-1">
                  <Label
                    htmlFor="capex-edit-nfnum"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Nº da Nota Fiscal (opcional)
                  </Label>
                  <Input
                    id="capex-edit-nfnum"
                    value={nfNumero}
                    onChange={(e) => setNfNumero(e.target.value)}
                    className="h-9 text-sm mt-1 bg-white"
                    placeholder="Ex: NF-1092"
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
