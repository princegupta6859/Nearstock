
'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react'
import { createClient } from '@/lib/supabase/client'
import { fetchMyProfile } from '@/lib/api'
import type { Profile } from '@/lib/types'
import { User, Session } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  profileRole: Profile['role'] | null
  loading: boolean
  roleLoading: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (
    email: string,
    password: string,
    metadata: Record<string, unknown>
  ) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: Error | null }>
  updatePassword: (password: string) => Promise<{ error: Error | null }>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [roleLoading, setRoleLoading] = useState(true)

  const supabase = createClient()

  // Load the initial session and listen for authentication changes.
  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return

      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  // Fetch the actual role from the profiles table.
  useEffect(() => {
    let active = true

    async function loadProfile() {
      setProfile(null)

      if (!user) {
        setRoleLoading(false)
        return
      }

      setRoleLoading(true)

      try {
        const result = await fetchMyProfile()

        if (active) {
          setProfile(result)
        }
      } catch (error) {
        console.error('Failed to load user profile:', error)

        if (active) {
          setProfile(null)
        }
      } finally {
        if (active) {
          setRoleLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [user?.id])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    return { error: error ? new Error(error.message) : null }
  }

  const signUp = async (
    email: string,
    password: string,
    metadata: Record<string, unknown>
  ) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    })

    return { error: error ? new Error(error.message) : null }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    return { error: error ? new Error(error.message) : null }
  }

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password })

    return { error: error ? new Error(error.message) : null }
  }

  const refreshSession = async () => {
    const {
      data: { session },
    } = await supabase.auth.refreshSession()

    setSession(session)
    setUser(session?.user ?? null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        profileRole: profile?.role ?? null,
        loading,
        roleLoading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
        refreshSession,
      }}
    >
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
