import type { User } from '@/types'

/**
 * Usuários Intermediário liberados para o recurso Obra/CAPEX (além do Master).
 * Comparação em minúsculas com o e-mail do usuário logado.
 */
export const CAPEX_ALLOWED_EMAILS: string[] = ['leticiathreemed@gmail.com']

/** Master sempre tem acesso ao CAPEX; demais papéis só se o e-mail estiver na allowlist. */
export const canAccessCapex = (user: User | null | undefined): boolean => {
  if (!user) return false
  if (user.role === 'master') return true
  const email = (user.email || '').trim().toLowerCase()
  return email !== '' && CAPEX_ALLOWED_EMAILS.includes(email)
}
