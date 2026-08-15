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
    // Calls the custom backend route that authenticates by the `name`
    // field (unique on users) + password, returning a standard PocketBase
    // auth response (token + record) which the SDK stores automatically.
    const res = await pb.send('/api/login-by-name', {
      method: 'POST',
      body: { nome, password },
    })

    // PocketBase JS SDK: persist the returned token/record the same way
    // authWithPassword does, so the authStore is populated and the token
    // is sent on subsequent requests.
    pb.authStore.save(res.token, res.record)

    const record = res.record as unknown as User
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
