import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('ideahub_user')
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  })
  const [token, setToken] = useState(() => localStorage.getItem('ideahub_token') || null)

  const login = useCallback(async (username, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Login failed')
    localStorage.setItem('ideahub_token', data.token)
    localStorage.setItem('ideahub_user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (username, email, password, fullName) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, full_name: fullName })
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Registration failed')
    localStorage.setItem('ideahub_token', data.token)
    localStorage.setItem('ideahub_user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('ideahub_token')
    localStorage.removeItem('ideahub_user')
    setToken(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (fields) => {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(fields)
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Profile update failed')
    localStorage.setItem('ideahub_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }, [token])

  const setAuth = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem('ideahub_token', newToken)
      setToken(newToken)
    }
    if (newUser) {
      localStorage.setItem('ideahub_user', JSON.stringify(newUser))
      setUser(newUser)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, updateProfile, setAuth, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
