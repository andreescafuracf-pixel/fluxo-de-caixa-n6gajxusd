import React, { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { User } from '@/types'
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import logoThreeMed from '@/assets/logo-three-c7496.jpg'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const Login: React.FC = () => {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (user) {
    const isMaster = user.role === 'master'
    return <Navigate to={isMaster ? '/dashboard' : '/novo-lancamento'} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email) {
      setError('Por favor, informe seu e-mail.')
      return
    }

    if (!password) {
      setError('Por favor, informe sua senha.')
      return
    }

    setLoading(true)

    try {
      const authData = await pb.collection('users').authWithPassword(email, password)
      const record = authData.record as unknown as User

      if (record.ativo === false) {
        setError('Esta conta de usuário foi desativada pelo administrador.')
        pb.authStore.clear()
        setLoading(false)
        return
      }

      login(authData.token, record)

      if (record.role === 'master') {
        navigate('/dashboard')
      } else {
        navigate('/novo-lancamento')
      }
    } catch (err: unknown) {
      console.error('Login error:', err)
      setError('E-mail ou senha incorretos. Verifique suas credenciais.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 px-4 py-12">
      {/* Decorative Background Circles */}
      <div className="absolute top-1/4 left-1/4 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

      <Card className="z-10 w-full max-w-md border-slate-800/60 bg-white/95 shadow-2xl backdrop-blur">
        <CardHeader className="space-y-3 text-center pb-2">
          <div className="mx-auto flex items-center justify-center p-2 rounded-2xl bg-white shadow-sm border border-slate-100">
            <img
              src={logoThreeMed}
              alt="Three Med Logo"
              className="h-20 w-auto object-contain max-w-[220px]"
            />
          </div>
          <div>
            <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
              DFC — Fluxo de Caixa
            </CardTitle>
            <CardDescription className="text-xs font-medium text-slate-500 mt-0.5">
              Demonstrativo de Fluxo de Caixa Diário • Three Med
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {error && (
            <Alert variant="destructive" className="mb-4 bg-rose-50 text-rose-900 border-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-slate-700">
                E-mail institucional
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="exemplo@threemed.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10 border-slate-200 focus-visible:ring-cyan-500 text-sm"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                Senha de acesso
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 h-10 border-slate-200 focus-visible:ring-cyan-500 text-sm"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="mt-2 w-full h-10 bg-gradient-to-r from-[#0a2540] to-cyan-700 font-semibold hover:from-[#071d33] hover:to-cyan-800 text-white shadow-md shadow-cyan-900/20 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Autenticando...
                </>
              ) : (
                'Entrar no Sistema'
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col items-center justify-center border-t border-slate-100 py-3 bg-slate-50/50 rounded-b-xl">
          <p className="text-[11px] text-slate-500 text-center">
            Acesso restrito para colaboradores e gestores autorizados.
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
