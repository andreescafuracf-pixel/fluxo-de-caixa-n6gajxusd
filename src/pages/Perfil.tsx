import React, { useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'
import { Lock, Loader2, KeyRound, ShieldCheck, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const Perfil: React.FC = () => {
  const { user, role } = useAuth()
  const { toast } = useToast()

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isMaster = role === 'master'
  const isIntermediate = role === 'intermediate'
  const roleBadgeClass = isMaster
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]'
    : isIntermediate
      ? 'bg-cyan-100 text-cyan-800 border-cyan-300 text-[10px]'
      : 'bg-slate-100 text-slate-700 border-slate-300 text-[10px]'
  const roleBadgeText = isMaster ? 'MASTER' : isIntermediate ? 'INTERMEDIÁRIO' : 'BÁSICO'

  const getInitials = (name?: string) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }

  const resetForm = () => {
    setSenhaAtual('')
    setNovaSenha('')
    setConfirmarSenha('')
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      setError('Preencha todos os campos.')
      return
    }

    if (novaSenha.length < 8) {
      setError('A nova senha deve ter no mínimo 8 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setError('A confirmação de senha não corresponde à nova senha.')
      return
    }

    if (novaSenha === senhaAtual) {
      setError('A nova senha deve ser diferente da senha atual.')
      return
    }

    setLoading(true)
    try {
      // 1. Re-valida a senha atual reautenticando o usuário
      try {
        await pb.collection('users').authWithPassword(user?.email || '', senhaAtual)
      } catch {
        setError('A senha atual informada está incorreta.')
        setLoading(false)
        return
      }

      // 2. Atualiza a senha do próprio usuário
      await pb.collection('users').update(user!.id, {
        password: novaSenha,
        passwordConfirm: confirmarSenha,
      })

      toast({ title: 'Senha alterada com sucesso!' })
      resetForm()
    } catch (err: unknown) {
      console.error('Erro ao alterar senha:', err)
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message)
          : ''
      setError(msg || 'Erro ao alterar a senha. Tente novamente.')
      toast({ title: 'Erro ao alterar a senha', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Meu Perfil</h2>
        <p className="text-xs text-slate-500">
          Gerencie suas informações de conta e altere sua senha de acesso.
        </p>
      </div>

      {/* Account Info Card */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold text-slate-900">Informações da Conta</CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Dados do usuário autenticado no sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border border-cyan-200 bg-cyan-100 text-[#0a2540] font-bold">
              <AvatarFallback className="text-lg">{getInitials(user?.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{user?.name || 'Usuário'}</span>
                <Badge className={roleBadgeClass}>{roleBadgeText}</Badge>
              </div>
              <span className="block text-xs text-slate-500 font-mono">{user?.email || '—'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password Card */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-cyan-700" />
            Alterar Senha
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Informe sua senha atual e a nova senha desejada. A nova senha deve ter no mínimo 8
            caracteres.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4 bg-rose-50 border-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              <AlertDescription className="text-xs font-medium text-rose-900">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="senha-atual" className="text-xs font-semibold text-slate-700">
                Senha atual
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="senha-atual"
                  type="password"
                  placeholder="••••••••"
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  className="pl-9 h-10 border-slate-200 focus-visible:ring-cyan-500 text-sm"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="nova-senha" className="text-xs font-semibold text-slate-700">
                  Nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="nova-senha"
                    type="password"
                    placeholder="••••••••"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    className="pl-9 h-10 border-slate-200 focus-visible:ring-cyan-500 text-sm"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmar-senha" className="text-xs font-semibold text-slate-700">
                  Confirmar nova senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="confirmar-senha"
                    type="password"
                    placeholder="••••••••"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    className="pl-9 h-10 border-slate-200 focus-visible:ring-cyan-500 text-sm"
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-cyan-50/60 border border-cyan-100 rounded-lg p-3">
              <ShieldCheck className="h-4 w-4 text-cyan-700 shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-600">
                Sua senha é confidencial. Nunca compartilhe suas credenciais com terceiros. Após
                alterar a senha, você continuará logado e poderá continuar usando o sistema
                normalmente.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                disabled={loading}
                className="text-xs"
              >
                Limpar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#0a2540] hover:bg-[#071d33] text-white font-semibold text-xs gap-1.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Alterando...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Alterar Senha
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
