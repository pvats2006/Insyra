import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useAnalysisStore } from './analysisStore'

export const useAuthStore = create((set, get) => ({
  user: null,
  session: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
  isInitialized: false,

  initialize: async () => {
    if (get().isInitialized) return;
    
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session) {
        set({ user: session.user, session, isAuthenticated: true })
        await get().fetchProfile(session.user.id)
      }
      set({ isLoading: false })

      supabase.auth.onAuthStateChange(async (event, currentSession) => {
        if (currentSession) {
          set({ user: currentSession.user, session: currentSession, isAuthenticated: true })
          await get().fetchProfile(currentSession.user.id)
        } else {
          set({ user: null, session: null, isAuthenticated: false, profile: null })
        }
      })
      
      set({ isInitialized: true })
    } catch (error) {
      console.error('Error during auth initialization:', error)
      set({ isLoading: false, error: error.message, isInitialized: true })
    }
  },

  fetchProfile: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
        
      if (error) {
        console.error('Error fetching profile:', error)
        return
      }
      
      if (data) {
        set({ profile: data })
      }
    } catch (error) {
      console.error('Exception fetching profile:', error)
    }
  },

  signInWithEmail: async (email, password) => {
    set({ error: null })
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) {
      set({ error: error.message })
    }
    return { data, error }
  },

  signUpWithEmail: async (email, password, metadata) => {
    set({ error: null })
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata }
    })
    
    if (error) {
      set({ error: error.message })
    }
    return { data, error }
  },

  signInWithGoogle: async () => {
    set({ error: null })
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
    
    if (error) {
      set({ error: error.message })
    }
    return { data, error }
  },

  signOut: async () => {
    set({ error: null })
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Sign out error:', error)
    } else {
      set({ user: null, session: null, isAuthenticated: false, profile: null })
      useAnalysisStore.getState().resetAll?.()
    }
  },

  updateProfile: async (updates) => {
    const user = get().user
    if (!user) return { error: { message: 'Not authenticated' } }
    
    set({ error: null })
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single()
      
    if (error) {
      set({ error: error.message })
      return { error }
    }
    
    if (data) {
      set({ profile: data })
    }
    return { data }
  },

  clearError: () => set({ error: null })
}))
