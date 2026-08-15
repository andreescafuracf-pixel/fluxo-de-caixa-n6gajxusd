import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { User } from '@/types'

interface AuthContextType {
  user: User | null
  role: 'basic' | 'master' | null
  isLoading: boolean
  login: (token: string, record: User) => void
  loginByName: (nome: string, password: string) => Promise<{ record: User }>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    if (pb.authStore.isValid && pb.authStore.record) {
      const rec = pb.authStore.record as unknown as User
      setUser(rec)
    } else {
      setUser(null)
    }
    setIsLoading(false)

    const unsubscribe = pb.authStore.onChange((_token, model) => {
      if (model) {
        setUser(model as unknown as User)
      } else {
        setUser(null)
      }
    })

    return () => {
      unsubscribe()
    }
  }, [])

  const login = (_token: string, record: User) => {
    setUser(record)
  }

  const loginByName = async (nome: string, password: string) => {
    // Two-step login by name (no custom route needed):
    // 1. find the user record in `users` filtering by the `name` field
    // 2. authenticate with the standard PocketBase password flow using
    //    that user's email — the SDK stores the token/record automatically.
    let userIdentity: string
    try {
      const found = await pb
        .collection('users')
        .getFirstListItem(`name="${nome.replace(/"/g, '')}"`)
      if (!found.email) {
        throw new Error('Usuário sem email cadastrado.')
      }
      userIdentity = found.email
    } catch {
      throw new Error('Nome ou senha incorretos. Verifique suas credenciais.')
    }

    const authRes = await pb.collection('users').authWithPassword(userIdentity, password)

    const record = authRes.record as unknown as User
    setUser(record)
    return { record }
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
  }

  const role = user ? user.role || 'basic' : null

  return (
    <AuthContext.Provider value={{ user, role, isLoading, login, loginByName, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
