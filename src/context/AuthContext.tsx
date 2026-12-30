import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { DEMO_STAFF_USER, DEMO_USER } from '../data/mockData'
import type { UserProfile, UserRole } from '../types/inventory'

interface AuthContextValue {
  user: UserProfile | null
  isAdmin: boolean
  loading: boolean
  isDemoMode: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string; message?: string }>
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>
  demoSignIn: (role?: UserRole) => void
  signOut: () => Promise<void>
}

const DEMO_AUTH_KEY = 'nur_inventory_demo_auth'
const AuthContext = createContext<AuthContextValue | null>(null)

function normalizeRole(raw: unknown): UserRole {
  return raw === 'admin' ? 'admin' : 'staff'
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const isDemoMode = !isSupabaseConfigured

  const loadSupabaseProfile = useCallback(async (userId: string, fallbackEmail = '') => {
    if (!supabase) return null
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, avatar_url')
      .eq('id', userId)
      .maybeSingle()

    if (data) {
      return {
        id: data.id as string,
        full_name: (data.full_name as string) || fallbackEmail.split('@')[0] || 'Store User',
        email: (data.email as string) || fallbackEmail,
        role: normalizeRole(data.role),
        avatar_url: (data.avatar_url as string | undefined) || undefined,
      } as UserProfile
    }
    return {
      id: userId,
      full_name: fallbackEmail.split('@')[0] || 'Store User',
      email: fallbackEmail,
      role: 'staff',
    } as UserProfile
  }, [])

  useEffect(() => {
    if (isDemoMode) {
      const saved = localStorage.getItem(DEMO_AUTH_KEY)
      if (saved === 'admin' || saved === 'signed_in') {
        setUser(DEMO_USER)
      } else if (saved === 'staff') {
        setUser(DEMO_STAFF_USER)
      }
      setLoading(false)
      return
    }

    let mounted = true
    supabase!.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      if (data.session?.user) {
        const profile = await loadSupabaseProfile(data.session.user.id, data.session.user.email)
        if (mounted) setUser(profile)
      } else {
        setUser(null)
      }
      if (mounted) setLoading(false)
    })

    const { data: listener } = supabase!.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id, session.user.email)
        if (mounted) setUser(profile)
      } else if (mounted) {
        setUser(null)
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [isDemoMode, loadSupabaseProfile])

  const signIn = async (email: string, password: string) => {
    if (isDemoMode) {
      if (!email.trim() || !password.trim()) {
        return { error: 'Please enter both email and password.' }
      }
      const isStaffEmail = email.toLowerCase().includes('staff')
      localStorage.setItem(DEMO_AUTH_KEY, isStaffEmail ? 'staff' : 'admin')
      setUser(isStaffEmail ? DEMO_STAFF_USER : DEMO_USER)
      return {}
    }

    const { error } = await supabase!.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    return {}
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    if (isDemoMode) {
      localStorage.setItem(DEMO_AUTH_KEY, 'admin')
      setUser({ ...DEMO_USER, email: email.trim(), full_name: fullName.trim() || DEMO_USER.full_name })
      return { message: 'Demo account signed in.' }
    }

    const { error } = await supabase!.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) return { error: error.message }
    return { message: 'Account created! Check your email to confirm (or sign in if email confirmation is disabled).' }
  }

  const resetPassword = async (email: string) => {
    if (isDemoMode) {
      return { message: 'In Live Supabase Mode, a password reset link is sent to this email.' }
    }
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    if (error) return { error: error.message }
    return { message: 'Password reset link sent. Please check your inbox.' }
  }

  const demoSignIn = (role: UserRole = 'admin') => {
    localStorage.setItem(DEMO_AUTH_KEY, role)
    setUser(role === 'staff' ? DEMO_STAFF_USER : DEMO_USER)
  }

  const signOut = async () => {
    if (isDemoMode) {
      localStorage.removeItem(DEMO_AUTH_KEY)
      setUser(null)
      return
    }
    await supabase!.auth.signOut()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === 'admin',
        loading,
        isDemoMode,
        signIn,
        signUp,
        resetPassword,
        demoSignIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
