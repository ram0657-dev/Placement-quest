import React, { useState } from 'react'
import { Compass, ArrowRight, ShieldCheck, Database, Sparkles, Loader2 } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

interface AuthScreenProps {
  onDemoLogin: (name: string) => void
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onDemoLogin }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (!isSupabaseConfigured || !supabase) {
      onDemoLogin(fullName.trim() || email.split('@')[0] || 'Abhiram Krishna')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim() || email.split('@')[0] } },
        })
        if (error) throw error
        setMessage({
          type: 'success',
          text: 'Account created. Check your inbox to confirm your email, or sign in if confirmation is disabled.',
        })
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Authentication failed.' })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    if (!supabase) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setMessage({ type: 'error', text: error.message })
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#fafafa] dark:bg-[#09090b] relative overflow-hidden">
      {/* Subtle monochrome grid background like Vercel */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(113,113,122,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(113,113,122,0.16) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 78%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[400px]">
        {/* Brand mark */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm mb-3">
            <Compass className="w-5 h-5" strokeWidth={1.9} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Placement Quest
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Feb 2027 Campus Drive Workspace
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 shadow-sm">
          {/* Status badge */}
          <div className="flex items-center justify-between text-[11px] font-medium mb-5 pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
            <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isSupabaseConfigured ? 'Supabase Auth Live' : 'Local Preview Ready'}
            </span>
            <span className="font-mono text-zinc-400">v2.0</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Abhiram Krishna"
                  className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@snist.edu.in"
                className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
              />
            </div>

            {message && (
              <div
                className={`text-xs px-3 py-2 rounded-lg border ${
                  message.type === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 text-sm font-medium inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {isSupabaseConfigured && (
            <>
              <div className="my-4 flex items-center gap-3 text-[11px] text-zinc-400">
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                <span>OR</span>
                <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <button
                type="button"
                onClick={handleGoogle}
                className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-sm font-medium text-zinc-800 dark:text-zinc-200 transition"
              >
                Continue with Google
              </button>
            </>
          )}

          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => onDemoLogin('Abhiram Krishna')}
              className="mt-3 w-full h-9 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Continue in Local Preview Mode
            </button>
          )}

          <div className="mt-5 text-center text-xs text-zinc-500">
            {mode === 'signin' ? 'New to Placement Quest?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin')
                setMessage(null)
              }}
              className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
            >
              {mode === 'signin' ? 'Create account' : 'Sign in'}
            </button>
          </div>
        </div>

        {/* Minimal capability pills */}
        <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-zinc-500 dark:text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> RLS Auth
          </span>
          <span className="inline-flex items-center gap-1">
            <Database className="w-3.5 h-3.5" /> PostgreSQL
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Live Sync
          </span>
        </div>
      </div>
    </div>
  )
}
