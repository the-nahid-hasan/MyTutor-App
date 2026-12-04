'use client'

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import { api } from '@/_lib/api'

// User types based on your backend
export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  verified: boolean
  status: string
  profileImage?: string
  bio?: string
  skills?: string
  phone?: string
  grade?: string
  education?: string
  location?: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  login: (userData: User) => void
  logout: () => void
  updateUser: (userData: Partial<User>) => void
  refreshAuth: () => Promise<void>
  hasRole: (roles: UserRole | UserRole[]) => boolean
  isVerified: () => boolean
  isActive: () => boolean
  checkPermission: (permission: (user: User) => boolean) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      const token = Cookies.get('token')
      if (!token) {
        setUser(null)
        return
      }

      const userCookie = Cookies.get('user')
      if (userCookie) {
        try {
          setUser(JSON.parse(userCookie))
        } catch {
          Cookies.remove('user')
        }
      }

      // Validate token with backend and refresh user state
      const res = await api.get<{ success: boolean; user: User }>('auth/me')
      if (res.data?.user) {
        setUser(res.data.user)
        Cookies.set('user', JSON.stringify(res.data.user), { expires: 7 })
      }
    } catch {
      Cookies.remove('user')
      Cookies.remove('token')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const login = (userData: User) => {
    setUser(userData)
    Cookies.set('user', JSON.stringify(userData), { expires: 7 }) // 7 days
  }

  const refreshAuth = async () => {
    await checkAuthStatus()
  }

  const logout = async () => {
    try {
      await api.post('auth/logout')
    } catch {
      // Proceed with local cleanup even if backend request fails
    }
    setUser(null)
    Cookies.remove('token')
    Cookies.remove('user')
    router.push('/')
  }

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData }
      setUser(updatedUser)
      Cookies.set('user', JSON.stringify(updatedUser), { expires: 7 })
    }
  }

  const hasRole = (roles: UserRole | UserRole[]): boolean => {
    if (!user) return false
    const roleArray = Array.isArray(roles) ? roles : [roles]
    return roleArray.includes(user.role)
  }

  const isVerified = (): boolean => {
    return user?.verified === true
  }

  const isActive = (): boolean => {
    return user?.status === 'active'
  }

  const checkPermission = (permission: (user: User) => boolean): boolean => {
    if (!user) return false
    return permission(user)
  }

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
    refreshAuth,
    hasRole,
    isVerified,
    isActive,
    checkPermission
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
