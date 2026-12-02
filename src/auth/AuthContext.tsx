import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '../data/supabase'
import { AuthContext } from './authStore'
import type { AuthContextValue } from './authStore'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return

    let isActive = true
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!isActive) return
      setSession(data.session)
      setError(sessionError?.message ?? null)
      setIsLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setIsLoading(false)
    })

    return () => {
      isActive = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      error,
      isConfigured: isSupabaseConfigured,
      isLoading,
      session,
      requestMagicLink: async (email: string) => {
        if (!supabase) throw new Error('Supabase is not configured')
        const redirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).toString()
        const { error: signInError } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        })
        if (signInError) throw signInError
      },
      signOut: async () => {
        if (!supabase) return
        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) throw signOutError
      },
    }),
    [error, isLoading, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
