import React, { createContext, useContext, useState } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kohra_user')
      return saved ? JSON.parse(saved) : { name: 'Guest Rider', role: 'rider', isGuest: true }
    } catch {
      return { name: 'Guest Rider', role: 'rider', isGuest: true }
    }
  })

  const continueAsGuest = (role = 'rider') => {
    const guest = {
      name: role === 'dispatcher' ? 'Guest Dispatcher' : 'Guest Rider',
      role,
      isGuest: true,
    }
    localStorage.removeItem('kohra_token')
    localStorage.setItem('kohra_user', JSON.stringify(guest))
    setUser(guest)
  }

  const switchRole = (role) => {
    const next = { ...user, role }
    localStorage.setItem('kohra_user', JSON.stringify(next))
    setUser(next)
  }

  const login = async (email, password) => {
    const res = await api.login({ email, password })
    localStorage.setItem('kohra_token', res.token)
    localStorage.setItem('kohra_user', JSON.stringify({ ...res.user, isGuest: false }))
    setUser({ ...res.user, isGuest: false })
    return res.user
  }

  const signup = async (name, email, password, role) => {
    const res = await api.signup({ name, email, password, role })
    localStorage.setItem('kohra_token', res.token)
    localStorage.setItem('kohra_user', JSON.stringify({ ...res.user, isGuest: false }))
    setUser({ ...res.user, isGuest: false })
    return res.user
  }

  const logout = () => continueAsGuest('rider')

  return (
    <AuthContext.Provider
      value={{ user, continueAsGuest, switchRole, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
