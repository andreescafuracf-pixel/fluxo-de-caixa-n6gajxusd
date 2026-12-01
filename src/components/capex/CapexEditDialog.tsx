import React, { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import { useToast } from '@/hooks/use-toast'
import { transactionService } from '@/services/api'
import { CapexRow } from '@/lib/capex'
import { CAPEX_CATEGORIAS, CAPEX_TIPO_FLUXO } from '@/lib/capexConstants'

interface CapexEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: CapexRow | null
  onSaved: () => void | Promise<void>
}

/** Diálogo de edição de um lançamento Obra / CAPEX (somente Master). */
export const CapexEditDialog: React.FC<CapexEditDialogProps> = ({
  open,
  onOpenChange,
  row,
  onSaved,
}) => {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [data, setData] = useState('')
  const [categoria, setCategoria] = useState<string>(CAPEX_CATEGORIAS[0])
  const [descricao, setDescricao] = useState('')
  const [fornecedor, setFornecedor] = useState('')
  const [valor, setValor] = useState('')
  const [nf, setNf] = useState('')

  useEffect(() => {
    if (row && open) {
      setData(row.data || '')
      setCategoria(
        (CAPEX_CATEGORIAS as readonly string[]).includes(row.categoria) ? row.categoria : 'Outros',
      )
      setDescricao(row.descricao || '')
      setFornecedor(row.fornecedor || '')
      setValor(row.valor ? String(row.valor) : '')
      setNf(row.nf || '')
    }
  }, [row, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!row) return

    const valNum = parseFloat(valor.replace(',', '.'))
    if (isNaN(valNum) || valNum <= 0) {
      toast({
        title: 'Valor inválido',
        description: 'Informe um valor positivo maior que zero.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const updateData: {
        tipo_fluxo: typeof CAPEX_TIPO_FLUXO
        capex_categoria: string
        descricao: string
        fonte_pagadora: string
        valor: number
        data: string
        data_pagamento: string
        nf_numero?: string
        nf_status?: 'emitida'
      } = {
        tipo_fluxo: CAPEX_TIPO_FLUXO,
        capex_categoria: categoria,
        descricao: descricao.trim(),
        fonte_pagadora: fornecedor.trim(),
        valor: valNum,
        data: data,
        data_pagamento: data,
      }
      if (nf.trim()) {
        updateData.nf_numero = nf.trim()
        updateData.nf_status = 'emitida'
      }

      await transactionService.update(row.id, updateData)
      toast({ title: 'Lançamento CAPEX atualizado com sucesso!' })
      await onSaved()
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
          <DialogTitle className="text-base font-bold text-slate-900">
            Editar Lançamento — Obra / CAPEX
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Alterações visíveis apenas na planilha Obras / CAPEX (acesso Master).
          </DialogDescription>
        </DialogHeader>

        {row && (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="capex-edit-categoria" className="text-xs font-semibold">
                Categoria de Investimento <span className="text-rose-500">*</span>
              </Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger id="capex-edit-categoria" className="h-9 text-xs">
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
              <Label htmlFor="capex-edit-desc" className="text-xs font-semibold">
                Descrição <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="capex-edit-desc"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: Reforma da recepção — 2ª etapa"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-fornecedor" className="text-xs font-semibold">
                  Fornecedor <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="capex-edit-fornecedor"
                  value={fornecedor}
                  onChange={(e) => setFornecedor(e.target.value)}
                  placeholder="Ex: Construtora Alfa"
                  autoComplete="off"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-valor" className="text-xs font-semibold">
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
                  className="font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-data" className="text-xs font-semibold">
                  Data do Desembolso <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="capex-edit-data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="capex-edit-nf" className="text-xs font-semibold">
                  Nº da Nota Fiscal (opcional)
                </Label>
                <Input
                  id="capex-edit-nf"
                  value={nf}
                  onChange={(e) => setNf(e.target.value)}
                  placeholder="Ex: NF-2231"
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar Alterações'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
