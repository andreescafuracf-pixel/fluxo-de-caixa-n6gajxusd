import React, { useState, useEffect } from 'react'
import { userService } from '@/services/api'
import { User, UserRole } from '@/types'
import { useAuth } from '@/contexts/AuthContext'
import { formatDateBR } from '@/hooks/use-current-balance'

import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  UserX,
  Loader2,
  AlertTriangle,
} from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { useToast } from '@/hooks/use-toast'

export const Usuarios: React.FC = () => {
  const { toast } = useToast()
  const { user: currentUser } = useAuth()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  // Modal Create
  const [openCreate, setOpenCreate] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState<UserRole>('basic')
  const [submitting, setSubmitting] = useState(false)

  // Modal Role Change
  const [roleChangeUser, setRoleChangeUser] = useState<User | null>(null)
  const [targetRole, setTargetRole] = useState<UserRole>('basic')

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const list = await userService.getAll()
      setUsers(list)
    } catch (err) {
      console.error('Error loading users', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName) return

    setSubmitting(true)
    try {
      await userService.createUser({
        name: newName.trim(),
        email: newEmail.trim() || undefined,
        role: newRole,
      })

      toast({
        title: 'Usuário criado com sucesso!',
        description: `A conta para ${newName} foi criada com a senha padrão Skip@Pass.`,
      })

      setOpenCreate(false)
      setNewEmail('')
      setNewName('')
      await loadUsers()
    } catch (err: unknown) {
      console.error(err)
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message)
          : ''
      toast({
        title:
          msg.includes('unique') || msg.includes('únic')
            ? 'Já existe um usuário com esse nome.'
            : 'Erro ao criar usuário',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmRoleChange = async () => {
    if (!roleChangeUser) return
    setSubmitting(true)
    try {
      await userService.updateRole(roleChangeUser.id, targetRole)
      toast({ title: 'Papel de acesso alterado com sucesso!' })
      setRoleChangeUser(null)
      await loadUsers()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao alterar papel do usuário', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleAtivo = async (user: User) => {
    try {
      await userService.updateAtivo(user.id, !user.ativo)
      toast({ title: `Usuário ${!user.ativo ? 'ativado' : 'desativado'} com sucesso!` })
      await loadUsers()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao alterar status do usuário', variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Gestão de Usuários e Acessos</h2>
          <p className="text-xs text-slate-500">
            Controle colaboradores com papel Básico (apenas lançamento) ou Master (total).
          </p>
        </div>

        <Button
          onClick={() => setOpenCreate(true)}
          className="bg-[#0a2540] hover:bg-[#071d33] text-white font-semibold text-xs gap-1.5 shadow-sm"
        >
          <UserPlus className="h-4 w-4" />
          <span>Convidar / Adicionar Usuário</span>
        </Button>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                <th className="p-3">Nome / Usuário</th>
                <th className="p-3">E-mail (opcional)</th>
                <th className="p-3">Papel de Acesso</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Criado em</th>
                <th className="p-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isMaster = u.role === 'master'
                const isSelf = u.id === currentUser?.id
                const isAtivo = u.ativo !== false

                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-semibold text-slate-900">
                      {u.name || 'Sem Nome'}
                      {isSelf && (
                        <span className="ml-1.5 text-[10px] text-emerald-600 font-bold">
                          (Você)
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600 font-mono">{u.email || '—'}</td>
                    <td className="p-3">
                      <Badge
                        className={
                          isMaster
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-100 text-slate-800 border-slate-300'
                        }
                      >
                        {isMaster ? 'MASTER' : 'BÁSICO'}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      {isAtivo ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          Ativo
                        </Badge>
                      ) : (
                        <Badge
                          variant="destructive"
                          className="bg-rose-50 text-rose-700 border-rose-200"
                        >
                          Inativo
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-slate-500">{formatDateBR(u.created)}</td>
                    <td className="p-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {!isSelf && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setRoleChangeUser(u)
                                setTargetRole(isMaster ? 'basic' : 'master')
                              }}
                              className="h-7 text-[11px] px-2"
                            >
                              Alterar Papel
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleAtivo(u)}
                              className={
                                isAtivo
                                  ? 'h-7 text-xs text-rose-600 hover:bg-rose-50'
                                  : 'h-7 text-xs text-emerald-600 hover:bg-emerald-50'
                              }
                            >
                              {isAtivo ? 'Desativar' : 'Ativar'}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE USER MODAL */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Adicionar Novo Usuário
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateUser} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-name" className="text-xs font-semibold">
                Nome <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="user-name"
                placeholder="Ex: João da Silva"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <p className="text-[11px] text-slate-500">
                O nome é o identificador de login do usuário e deve ser único no sistema.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email" className="text-xs font-semibold">
                E-mail (opcional)
              </Label>
              <Input
                id="user-email"
                type="email"
                placeholder="exemplo@clinica.com.br"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <p className="text-[11px] text-slate-500">
                Campo opcional — útil para recuperação de senha futura.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Papel de Acesso</Label>
              <Select value={newRole} onValueChange={(v) => setNewRole(v as UserRole)}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Básico (Apenas Novo Lançamento)</SelectItem>
                  <SelectItem value="master">
                    Master (Acesso Total + Dashboard + Planilhas)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
              * A senha temporária do usuário será definida como <strong>Skip@Pass</strong>.
            </p>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#0a2540] hover:bg-[#071d33] text-white font-semibold"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Criar Usuário'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CHANGE ROLE CONFIRMATION */}
      <Dialog open={!!roleChangeUser} onOpenChange={(open) => !open && setRoleChangeUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Confirmar Alteração de Papel
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Você está alterando o papel de <strong>{roleChangeUser?.name}</strong> para{' '}
              <strong>{targetRole.toUpperCase()}</strong>.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setRoleChangeUser(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmRoleChange}
              disabled={submitting}
              className="bg-[#0a2540] hover:bg-[#071d33] text-white"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
