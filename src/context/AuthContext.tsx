'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { SESSION_EXPIRED } from '@/lib/api'

interface AuthUser {
  id: string
  full_name: string
  email: string
  role: string
}

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  loading: boolean
  sessionExpired: boolean
  setAuth: (token: string, user: AuthUser) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  sessionExpired: false,
  setAuth: () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)

  useEffect(() => {
    function syncSession() {
      const storedToken = localStorage.getItem('token')
      const storedUser = localStorage.getItem('user')
      try {
        const account = storedUser && storedToken ? JSON.parse(storedUser) : null
        setToken(account ? storedToken : null)
        setUser(account)
        if (account) setSessionExpired(false)
      } catch {
        logout()
      }
    }
    function onStorage(event: StorageEvent) {
      if (!event.key || event.key === 'token' || event.key === 'user') syncSession()
    }
    function expire() {
      logout()
      setSessionExpired(true)
    }
    window.addEventListener(SESSION_EXPIRED, expire)
    window.addEventListener('storage', onStorage)
    syncSession()
    setLoading(false)
    return () => {
      window.removeEventListener(SESSION_EXPIRED, expire)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  function setAuth(token: string, user: AuthUser) {
    setSessionExpired(false)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    setToken(token)
    setUser(user)
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, sessionExpired, setAuth, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
