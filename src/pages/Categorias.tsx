import React, { useState, useEffect } from 'react'
import { categoryService, transactionService } from '@/services/api'
import { ExpenseCategory } from '@/types'

import { Tags, Plus, Pencil, Trash2, AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'

export const Categorias: React.FC = () => {
  const { toast } = useToast()
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [loading, setLoading] = useState(true)

  // Modal Create / Edit
  const [modalOpen, setOpenModal] = useState(false)
  const [editCategory, setEditCategory] = useState<ExpenseCategory | null>(null)
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState('#059669')
  const [submitting, setSubmitting] = useState(false)

  // Modal Delete
  const [deleteCategory, setDeleteCategory] = useState<ExpenseCategory | null>(null)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    setLoading(true)
    try {
      const list = await categoryService.getAll()
      setCategories(list)
    } catch (err) {
      console.error('Error loading categories', err)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenCreate = () => {
    setEditCategory(null)
    setNome('')
    setCor('#059669')
    setOpenModal(true)
  }

  const handleOpenEdit = (cat: ExpenseCategory) => {
    setEditCategory(cat)
    setNome(cat.nome)
    setCor(cat.cor || '#059669')
    setOpenModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return

    setSubmitting(true)
    try {
      if (editCategory) {
        await categoryService.update(editCategory.id, {
          nome: nome.trim(),
          cor: cor,
        })
        toast({ title: 'Categoria atualizada com sucesso!' })
      } else {
        await categoryService.create({
          nome: nome.trim(),
          cor: cor,
          is_sistema: false,
        })
        toast({ title: 'Categoria criada com sucesso!' })
      }
      setOpenModal(false)
      await loadCategories()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao salvar categoria', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteCategory) return
    setSubmitting(true)
    try {
      // Check if transactions exist with this category
      const txs = await transactionService.getFiltered(`categoria = '${deleteCategory.id}'`)
      if (txs.length > 0) {
        toast({
          title: 'Não é possível excluir esta categoria',
          description: `Existem ${txs.length} lançamentos vinculados a esta categoria. Reatribua-os antes de excluir.`,
          variant: 'destructive',
        })
        setDeleteCategory(null)
        setSubmitting(false)
        return
      }

      await categoryService.delete(deleteCategory.id)
      toast({ title: 'Categoria excluída com sucesso!' })
      setDeleteCategory(null)
      await loadCategories()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao excluir categoria', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Categorias de Despesa</h2>
          <p className="text-xs text-slate-500">
            Gerencie os centros de custo e categorias para classificação financeira.
          </p>
        </div>

        <Button
          onClick={handleOpenCreate}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-1.5 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Nova Categoria</span>
        </Button>
      </div>

      {/* Grid of Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <Card
            key={cat.id}
            className="border-slate-200 bg-white hover:shadow-md transition-shadow"
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="h-4 w-4 rounded-full shrink-0 shadow-sm"
                  style={{ backgroundColor: cat.cor || '#059669' }}
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{cat.nome}</h3>
                  {cat.is_sistema && (
                    <span className="text-[10px] text-slate-400 font-medium">Sistema</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleOpenEdit(cat)}
                  className="h-8 w-8 text-slate-400 hover:text-emerald-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteCategory(cat)}
                  className="h-8 w-8 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CREATE / EDIT DIALOG */}
      <Dialog open={modalOpen} onOpenChange={setOpenModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editCategory ? 'Editar Categoria' : 'Nova Categoria'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-nome-field" className="text-xs font-semibold">
                Nome da Categoria
              </Label>
              <Input
                id="cat-nome-field"
                placeholder="Ex: Material Médico"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-color-field" className="text-xs font-semibold">
                Cor de Exibição
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  id="cat-color-field"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                  className="h-10 w-14 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-xs text-slate-500 font-mono">{cor}</span>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE DIALOG */}
      <Dialog open={!!deleteCategory} onOpenChange={(open) => !open && setDeleteCategory(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              Excluir Categoria
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Tem certeza que deseja excluir a categoria "{deleteCategory?.nome}"?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteCategory(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
