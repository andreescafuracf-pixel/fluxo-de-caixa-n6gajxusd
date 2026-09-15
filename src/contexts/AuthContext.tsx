import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { User } from '@/types'

interface AuthContextType {
  user: User | null
  role: 'basic' | 'intermediate' | 'master' | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ record: User }>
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

  const login = async (email: string, password: string) => {
    const authRes = await pb.collection('users').authWithPassword(email, password)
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
    <AuthContext.Provider value={{ user, role, isLoading, login, logout }}>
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
