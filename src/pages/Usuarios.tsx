import React, { useState, useEffect } from 'react'
import { userService } from '@/services/api'
import { User, UserRole } from '@/types'
import { useAuth } from '@/contexts/AuthContext'
import { formatDateBR } from '@/hooks/use-current-balance'
import { useRealtime } from '@/hooks/use-realtime'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import type { RecordModel } from 'pocketbase'

import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  UserX,
  Loader2,
  AlertTriangle,
  Trash2,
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

  // Modal Delete
  const [deleteUser, setDeleteUser] = useState<User | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadUsers()
  }, [])

  // Sincronização em tempo real da lista de usuários
  useRealtime<RecordModel>('users', (data) => {
    if (data.action === 'create') {
      const newUser = data.record as unknown as User
      setUsers((prev) => {
        if (prev.some((u) => u.id === newUser.id)) return prev
        return [...prev, newUser].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      })
    } else if (data.action === 'update') {
      const updatedUser = data.record as unknown as User
      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u)))
    } else if (data.action === 'delete') {
      const deletedId = data.record.id
      setUsers((prev) => prev.filter((u) => u.id !== deletedId))
    }
  })

  const loadUsers = async () => {
    setLoading(true)
    try {
      const list = await userService.getAll()
      setUsers(list)
    } catch (err) {
      console.error('Error loading users', err)
      toast({
        title: 'Erro ao carregar usuários',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEmail || !newName) return

    setSubmitting(true)
    try {
      const created = await userService.createUser({
        name: newName.trim(),
        email: newEmail.trim(),
        role: newRole,
      })

      // Atualiza estado local imediatamente se realtime ainda não tiver feito
      setUsers((prev) => {
        if (prev.some((u) => u.id === created.id)) return prev
        return [...prev, created].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      })

      toast({
        title: 'Usuário criado com sucesso!',
        description: `A conta para ${newName} foi criada com a senha padrão Skip@Pass.`,
      })

      setOpenCreate(false)
      setNewEmail('')
      setNewName('')
    } catch (err: unknown) {
      console.error('Erro ao criar usuário:', err)
      const msg = getErrorMessage(err)
      toast({
        title: 'Erro ao criar usuário',
        description:
          msg.includes('unique') || msg.includes('únic')
            ? 'Já existe um usuário com esse e-mail ou nome cadastrado.'
            : msg || 'Verifique as informações fornecidas.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmRoleChange = async () => {
    if (!roleChangeUser) return
    const userId = roleChangeUser.id
    const newRole = targetRole
    const userName = roleChangeUser.name || roleChangeUser.email

    setSubmitting(true)
    try {
      const updated = await userService.updateRole(userId, newRole)

      // Atualiza o estado local imediatamente garantindo feedback instantâneo
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role || newRole } : u)),
      )

      const roleLabels: Record<UserRole, string> = {
        basic: 'Básico',
        intermediate: 'Intermediário',
        master: 'Master',
      }

      toast({
        title: 'Papel alterado com sucesso!',
        description: `O papel de ${userName} agora é ${roleLabels[newRole]}.`,
      })
      setRoleChangeUser(null)
    } catch (err) {
      console.error('Erro ao alterar papel do usuário:', err)
      const msg = getErrorMessage(err)
      toast({
        title: 'Erro ao alterar papel do usuário',
        description: msg || 'Verifique as permissões de acesso ou tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleAtivo = async (user: User) => {
    const nextStatus = !user.ativo
    try {
      const updated = await userService.updateAtivo(user.id, nextStatus)
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ativo: updated.ativo } : u)))
      toast({
        title: `Usuário ${nextStatus ? 'ativado' : 'desativado'} com sucesso!`,
        description: `${user.name || user.email} agora está ${nextStatus ? 'ativo' : 'inativo'}.`,
      })
    } catch (err) {
      console.error('Erro ao alterar status:', err)
      toast({
        title: 'Erro ao alterar status do usuário',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    }
  }

  const handleDeleteUser = async () => {
    if (!deleteUser) return
    const deletedId = deleteUser.id
    const userName = deleteUser.name || deleteUser.email

    setDeleting(true)
    try {
      await userService.delete(deletedId)
      setUsers((prev) => prev.filter((u) => u.id !== deletedId))
      toast({
        title: 'Usuário excluído com sucesso!',
        description: `A conta de ${userName} foi removida.`,
      })
      setDeleteUser(null)
    } catch (err) {
      console.error('Erro ao excluir usuário:', err)
      toast({
        title: 'Erro ao excluir usuário',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Gestão de Usuários e Acessos</h2>
          <p className="text-xs text-slate-500">
            Controle colaboradores com papel Básico, Intermediário ou Master (acesso total).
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
                <th className="p-3">Nome</th>
                <th className="p-3">E-mail</th>
                <th className="p-3">Papel de Acesso</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Criado em</th>
                <th className="p-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isMaster = u.role === 'master'
                const isIntermediate = u.role === 'intermediate'
                const isSelf = u.id === currentUser?.id
                const isAtivo = u.ativo !== false

                const roleBadgeClass = isMaster
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : isIntermediate
                    ? 'bg-cyan-100 text-cyan-800 border-cyan-300'
                    : 'bg-slate-100 text-slate-800 border-slate-300'
                const roleBadgeText = isMaster
                  ? 'MASTER'
                  : isIntermediate
                    ? 'INTERMEDIÁRIO'
                    : 'BÁSICO'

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
                      <Badge className={roleBadgeClass}>{roleBadgeText}</Badge>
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
                                setTargetRole(u.role || 'basic')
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

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteUser(u)}
                              className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Excluir usuário"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
              <Label htmlFor="user-email" className="text-xs font-semibold">
                E-mail <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="user-email"
                type="email"
                placeholder="exemplo@clinica.com.br"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
              <p className="text-[11px] text-slate-500">
                O email é o identificador de login do usuário e deve ser único no sistema.
              </p>
            </div>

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
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Papel de Acesso</Label>
              <Select value={newRole} onValueChange={(v) => setNewRole(v as UserRole)}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Básico (Apenas Novo Lançamento)</SelectItem>
                  <SelectItem value="intermediate">
                    Intermediário (Novo Lançamento, Planilhas, Pendências NF)
                  </SelectItem>
                  <SelectItem value="master">
                    Master (Acesso Total + Dashboard + Configurações)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
              * A senha temporária do usuário será definida como <strong>Skip@Pass</strong>.
              <br />
              Papeis: Básico (só Novo Lançamento), Intermediário (Novo Lançamento, Planilhas,
              Pendências NF) e Master (acesso total).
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

      {/* DELETE USER CONFIRMATION */}
      <Dialog open={!!deleteUser} onOpenChange={(open) => !open && setDeleteUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              Excluir Usuário
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Tem certeza que deseja excluir o usuário{' '}
              <strong>{deleteUser?.name || deleteUser?.email}</strong>? Esta ação não pode ser
              desfeita.
            </DialogDescription>
          </DialogHeader>

          {deleteUser && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <p>
                <strong>Nome:</strong> {deleteUser.name || '—'}
              </p>
              <p>
                <strong>E-mail:</strong> {deleteUser.email || '—'}
              </p>
              <p>
                <strong>Papel:</strong>{' '}
                {deleteUser.role === 'master'
                  ? 'MASTER'
                  : deleteUser.role === 'intermediate'
                    ? 'INTERMEDIÁRIO'
                    : 'BÁSICO'}
              </p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUser(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser} disabled={deleting}>
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-1" />
              )}
              Excluir Usuário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CHANGE ROLE MODAL */}
      <Dialog open={!!roleChangeUser} onOpenChange={(open) => !open && setRoleChangeUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-cyan-700" />
              Alterar Papel de Acesso
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Selecione o novo nível de permissão para{' '}
              <strong>{roleChangeUser?.name || roleChangeUser?.email}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <Label className="text-xs font-semibold text-slate-700">Novo Papel</Label>
            <Select value={targetRole} onValueChange={(v) => setTargetRole(v as UserRole)}>
              <SelectTrigger className="h-10 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="basic">Básico (Apenas Novo Lançamento)</SelectItem>
                <SelectItem value="intermediate">
                  Intermediário (Novo Lançamento, Planilhas, Pendências NF)
                </SelectItem>
                <SelectItem value="master">
                  Master (Acesso Total + Dashboard + Configurações)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setRoleChangeUser(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmRoleChange}
              disabled={submitting}
              className="bg-[#0a2540] hover:bg-[#071d33] text-white"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar Alteração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
