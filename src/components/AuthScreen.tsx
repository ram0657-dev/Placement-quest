import React, { Suspense, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  FileCheck2,
  Flame,
  Layers,
  Loader2,
  Menu,
  Mic,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

// Lazy-load the Three.js 3D Intelligence Core so core landing UI paints instantaneously
const IntelligenceCore3D = React.lazy(() => import('./IntelligenceCore3D'))

export interface PendingAccount {
  name: string
  email: string
  isDemo?: boolean
}

interface AuthScreenProps {
  onDemoLogin: (name: string) => void
  pendingAccount?: PendingAccount | null
  onContinuePending?: () => void
  onDismissPending?: () => void
}

const DEMO_Q = {
  tag: 'Quant · Profit & Loss Trap',
  phase: 'P3 · Hard',
  prompt:
    'A shopkeeper marks up an item by 40% above cost price and offers two successive discounts of 15% and 10%. What is the net profit or loss percentage?',
  options: ['15.0% profit', '7.1% profit', '10.6% profit', '2.8% loss'],
  answer: 1,
  explanation:
    'Let CP = 100. Marked price = 140. After 15% discount: 140 × 0.85 = 119. After 10% discount: 119 × 0.90 = 107.1. Net profit = 7.1% (common trap: adding discounts as 25% gives 5%, not compounding them).',
}

const PHASES = [
  { id: 'P1', name: 'Foundation', target: '45s / Q', height: 'lg:mt-16', accent: 'from-cyan-500/20 to-transparent border-cyan-400/25', desc: 'Core concepts & clean logic without trivial arithmetic.' },
  { id: 'P2', name: 'Standard', target: '60s / Q', height: 'lg:mt-10', accent: 'from-indigo-500/25 to-transparent border-indigo-400/30', desc: 'Multi-step TCS NQT & Wipro level deductions with distractors.' },
  { id: 'P3', name: 'Hard', target: '75s / Q', height: 'lg:mt-5', accent: 'from-violet-500/25 to-transparent border-violet-400/30', desc: 'TCS Advanced, Deloitte & edge-case traps under time pressure.' },
  { id: 'P4', name: 'Elite', target: '90s / Q', height: 'lg:mt-0', accent: 'from-emerald-500/25 to-transparent border-emerald-400/30', desc: 'Infosys DSE / SP & GCC-grade critical thinking mastery.' },
]

const COMPANIES = ['TCS NQT', 'Infosys DSE / SP', 'Deloitte NLA', 'Wipro Elite NTH', 'HCLTech GET', 'GCC & AI Roles']

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onDemoLogin,
  pendingAccount,
  onContinuePending,
  onDismissPending,
}) => {
  const [authOpen, setAuthOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [demoPick, setDemoPick] = useState<number | null>(null)
  const modalCloseRef = useRef<HTMLButtonElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthOpen(false)
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (authOpen) {
      prevFocusRef.current = document.activeElement as HTMLElement | null
      setTimeout(() => modalCloseRef.current?.focus(), 10)
    } else if (prevFocusRef.current) {
      prevFocusRef.current.focus()
      prevFocusRef.current = null
    }
  }, [authOpen])

  const openModal = (nextMode: 'signin' | 'signup' | 'forgot') => {
    setMode(nextMode)
    setMessage(null)
    setMobileMenuOpen(false)
    setAuthOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (!isSupabaseConfigured || !supabase) {
      if (mode === 'forgot') {
        setMessage({ type: 'error', text: 'Password recovery requires Supabase Auth to be configured.' })
        return
      }
      onDemoLogin(fullName.trim() || email.split('@')[0] || 'Candidate')
      return
    }

    setLoading(true)
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        })
        if (error) throw error
        setMessage({
          type: 'success',
          text: 'Password reset link sent! Check your email inbox (and spam folder).',
        })
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() || email.split('@')[0] } },
        })
        if (error) throw error
        setMessage({
          type: 'success',
          text: 'Account created! Check your inbox to verify your email, or sign in right away.',
        })
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Authentication failed.' })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    if (!supabase) {
      onDemoLogin('Candidate')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setMessage({ type: 'error', text: error.message })
      setAuthOpen(true)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#080C14] text-[#F1F5F9] relative overflow-x-clip">
      {/* Ambient Obsidian lighting & subtle geometric grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[720px]"
        style={{
          background:
            'radial-gradient(ellipse 55% 48% at 72% 18%, rgba(34,211,238,0.12), transparent 65%), radial-gradient(ellipse 55% 50% at 24% -6%, rgba(99,102,241,0.18), rgba(139,92,246,0.06) 42%, transparent 72%)',
        }}
      />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 obsidian-grid opacity-80" />

      {/* Translucent Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/70 bg-[#080C14]/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6366F1] to-[#22D3EE] text-[#080C14] flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Compass className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <span className="font-display text-[15px] font-semibold tracking-tight text-[#F1F5F9]">
              Placement Quest
            </span>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs font-medium text-[#94A3B8]">
            <a href="#preview" className="hover:text-[#F1F5F9] transition">
              Live Preview
            </a>
            <a href="#features" className="hover:text-[#F1F5F9] transition">
              Features
            </a>
            <a href="#phases" className="hover:text-[#F1F5F9] transition">
              Prep Phases
            </a>
            <a href="#companies" className="hover:text-[#F1F5F9] transition">
              2027 Drives
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openModal('signin')}
              className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-slate-800/60 transition"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="h-9 px-4 rounded-lg bg-[#6366F1] hover:bg-[#5558E6] text-white text-xs font-medium shadow-lg shadow-indigo-500/25 transition inline-flex items-center gap-1.5"
            >
              Start free <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden min-h-[40px] min-w-[40px] rounded-lg border border-slate-800 bg-[#101827]/80 flex items-center justify-center text-[#F1F5F9]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Nav Sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800/80 bg-[#080C14]/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-1 text-sm text-[#94A3B8]">
              {[
                ['#preview', 'Live Preview'],
                ['#features', 'Features'],
                ['#phases', 'Prep Phases'],
                ['#companies', '2027 Drives'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 px-2 rounded-lg hover:bg-slate-800/60 hover:text-[#F1F5F9] transition"
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => openModal('signin')}
                className="min-h-[42px] rounded-lg border border-slate-700 text-xs font-medium text-[#F1F5F9]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => openModal('signup')}
                className="min-h-[42px] rounded-lg bg-[#6366F1] text-xs font-medium text-white"
              >
                Start free
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {pendingAccount && onContinuePending && onDismissPending && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6" aria-label="Saved session confirmation">
            <div className="rounded-2xl border border-[#6366F1]/40 bg-[#101827]/90 backdrop-blur-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl shadow-indigo-950/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#6366F1]/20 border border-[#6366F1]/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#22D3EE]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F1F5F9] truncate">
                    Saved session found: {pendingAccount.name}
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    {pendingAccount.email} · {pendingAccount.isDemo ? 'Local preview' : 'Supabase cloud'} — confirm before opening your workspace.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onDismissPending}
                  className="min-h-[40px] px-3.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition"
                >
                  Sign out / Switch
                </button>
                <button
                  type="button"
                  onClick={onContinuePending}
                  className="min-h-[40px] px-4 rounded-lg bg-[#6366F1] hover:bg-[#5558E6] text-xs font-medium text-white shadow-lg shadow-indigo-500/25 transition inline-flex items-center gap-1.5"
                >
                  Continue <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Asymmetric 2-Column 3D Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-20 pb-16 lg:pb-24">
          <div className="grid lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-6 items-center">
            {/* Left Copy — completely independent of the 3D canvas */}
            <div className="animate-reveal space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-700/80 bg-[#101827]/80 text-[11px] font-medium text-[#94A3B8] backdrop-blur-md">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
                Built for 2027 Campus Drives · Resets daily at 5:00 AM IST
              </div>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-[62px] font-bold tracking-[-0.03em] leading-[1.04] text-[#F1F5F9]">
                Master campus drives with{' '}
                <span className="bg-gradient-to-r from-[#22D3EE] via-[#6366F1] to-[#8B5CF6] bg-clip-text text-transparent">
                  adaptive intelligence.
                </span>
              </h1>

              <p className="max-w-xl mx-auto lg:mx-0 text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Exam-grade AI aptitude sets, company mock simulations for TCS, Infosys, Wipro, Deloitte &amp; HCLTech,
                an isolated coding sandbox, and evidence-based Error Track Analysis — synced across phone and laptop.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openModal('signup')}
                  className="min-h-[44px] px-6 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium shadow-lg shadow-indigo-500/25 inline-flex items-center gap-2 transition"
                >
                  Start free <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleGoogle}
                  className="min-h-[44px] px-5 rounded-xl border border-slate-700/80 bg-[#101827]/90 hover:bg-[#172337] text-[#F1F5F9] text-sm font-medium inline-flex items-center gap-2.5 transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8.7 12 .7 7.4.7 3.5 3.3 1.6 7.1l3.6 2.8C6.1 7.1 8.8 5 12 5z" />
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                    <path fill="#FBBC05" d="M5.2 14.1c-.2-.6-.4-1.3-.4-2.1s.1-1.4.4-2.1L1.6 7.1C.6 9.1 0 11.4 0 14s.6 4.9 1.6 6.9l3.6-2.8z" />
                    <path fill="#34A853" d="M12 23.3c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.2 0-5.9-2.1-6.8-5l-3.6 2.8C3.5 20.7 7.4 23.3 12 23.3z" />
                  </svg>
                  Continue with Google
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-2 text-[11px] font-mono text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" /> Free forever
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" /> Sandboxed coding runner
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#8B5CF6]" aria-hidden="true" /> Cloud synced
                </span>
              </div>
            </div>

            {/* Right Interactive 3D Intelligence Core */}
            <div className="relative h-[320px] sm:h-[390px] lg:h-[460px] w-full flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-[78%] h-[78%] rounded-full blur-3xl opacity-35"
                style={{
                  background: 'radial-gradient(circle, rgba(99,102,241,0.55) 0%, rgba(34,211,238,0.28) 48%, transparent 72%)',
                }}
              />
              <Suspense
                fallback={
                  <div className="w-56 h-56 rounded-full border border-indigo-500/30 bg-[#101827]/50 flex items-center justify-center animate-float-slow">
                    <Compass className="w-12 h-12 text-[#22D3EE]/70" />
                  </div>
                }
              >
                <IntelligenceCore3D className="w-full h-full" />
              </Suspense>

              {/* Subtle spatial orbit legend chips */}
              <div className="pointer-events-none hidden sm:flex items-center gap-2 px-3 py-1 rounded-full glass-panel text-[10px] font-mono text-[#94A3B8] absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6366F1]" /> Aptitude
                <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] ml-1.5" /> Coding
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] ml-1.5" /> Verbal
                <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] ml-1.5" /> Core CS
              </div>
            </div>
          </div>
        </section>

        {/* Live Practice Preview */}
        <section id="preview" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 lg:pb-28">
          <div className="glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/60">
            <div className="px-4 sm:px-5 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8] bg-[#0B111E]/70">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                <span className="ml-2 text-[#F1F5F9]/80">Interactive Live Question Preview</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#6366F1]/15 text-[#818CF8] border border-[#6366F1]/30 inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" /> Exam-Grade Sample
                </span>
                <span className="hidden sm:inline px-2 py-0.5 rounded border border-slate-700/80 text-[#94A3B8]">
                  {DEMO_Q.phase}
                </span>
              </div>
            </div>

            <div className="grid lg:grid-cols-[1.52fr_1fr] divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80">
              {/* Keep answer options flat and crystal-clear for readability */}
              <div className="p-5 sm:p-7 space-y-5 bg-[#101827]/75">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#22D3EE] font-medium">{DEMO_Q.tag}</span>
                  <span className="font-mono text-[#94A3B8] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" /> target 75s
                  </span>
                </div>

                <p className="text-sm sm:text-[15px] font-medium leading-relaxed text-[#F1F5F9]">
                  {DEMO_Q.prompt}
                </p>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {DEMO_Q.options.map((opt, idx) => {
                    const chosen = demoPick === idx
                    const right = idx === DEMO_Q.answer
                    let cls =
                      'border-slate-700/80 bg-[#080C14]/70 hover:border-[#6366F1]/70 text-[#F1F5F9]'
                    if (demoPick !== null) {
                      if (right)
                        cls = 'border-[#34D399]/70 bg-[#34D399]/10 text-[#34D399]'
                      else if (chosen)
                        cls = 'border-[#FB7185]/70 bg-[#FB7185]/10 text-[#FB7185]'
                      else cls = 'border-slate-800 bg-[#080C14]/40 text-[#94A3B8] opacity-55'
                    }
                    return (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => setDemoPick(idx)}
                        className={`min-h-[44px] text-left px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition ${cls}`}
                      >
                        <span>
                          <span className="font-mono text-[#94A3B8] mr-2">{idx + 1}</span>
                          {opt}
                        </span>
                        {demoPick !== null && right && <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />}
                        {demoPick !== null && chosen && !right && <XCircle className="w-4 h-4 text-[#FB7185] shrink-0" />}
                      </button>
                    )
                  })}
                </div>

                {demoPick !== null && (
                  <div className="p-3.5 rounded-lg border border-slate-700/80 bg-[#080C14]/80 text-xs text-[#94A3B8] leading-relaxed flex flex-col gap-2">
                    <div>
                      <span className="font-semibold text-[#F1F5F9]">Explanation: </span>
                      {DEMO_Q.explanation}
                    </div>
                    <button
                      type="button"
                      onClick={() => openModal('signup')}
                      className="self-start text-[#22D3EE] font-medium hover:underline inline-flex items-center gap-1"
                    >
                      Unlock your daily personalized set <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Error Track Analysis Preview — explicitly marked illustrative */}
              <div className="p-5 sm:p-7 bg-[#080C14]/65 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FB7185]" aria-hidden="true" />
                    Error Track Analysis
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-[#FBBF24]/30 text-[#FBBF24] bg-[#FBBF24]/10">
                    Illustrative Data
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-[#172337]/70 p-3">
                    <div className="text-[10px] font-mono text-[#94A3B8]">Avg Solve Speed</div>
                    <div className="text-lg font-semibold font-mono text-[#F1F5F9] mt-0.5 tabular-nums">41s</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#172337]/70 p-3">
                    <div className="text-[10px] font-mono text-[#94A3B8]">Active Streak</div>
                    <div className="text-lg font-semibold font-mono text-[#F1F5F9] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                      <Flame className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" /> 12d
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                    Example Weak Topics
                  </div>
                  {[
                    { name: 'SQL · Indexing Traps', pct: 62, color: 'bg-[#FB7185]' },
                    { name: 'Seating · Circular', pct: 48, color: 'bg-[#FBBF24]' },
                    { name: 'Profit & Loss · Discounts', pct: 35, color: 'bg-[#22D3EE]' },
                  ].map((item) => (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#F1F5F9]">{item.name}</span>
                        <span className="font-mono text-[#94A3B8] tabular-nums">{item.pct}% err</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${item.color} transition-all duration-700`} style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  Sample preview only. Once signed in, your dashboard uses your real attempt speed, topic mastery, and spaced repetition queue.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Feature Showcase */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 lg:pb-28 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#22D3EE]">
              Engineered for outcomes
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
              Built to sharpen critical thinking, speed, and precision.
            </h2>
          </div>

          <div className="grid md:grid-cols-6 gap-4">
            {/* Wide spotlight card */}
            <div className="md:col-span-4 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6366F1]/25 to-[#22D3EE]/20 border border-[#6366F1]/30 flex items-center justify-center text-[#22D3EE]">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Unique daily AI sets with template deduplication
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-xl">
                  Every student receives fresh exam-grade questions tailored to weak topics — validated strictly and checked against numeric-only clones. Resets cleanly at 5:00 AM IST.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                <span className="px-2.5 py-1 rounded-md border border-slate-700/80 bg-[#080C14]/70 text-[#22D3EE]">
                  Schema Validated
                </span>
                <span className="px-2.5 py-1 rounded-md border border-slate-700/80 bg-[#080C14]/70 text-[#818CF8]">
                  Numeric-Template Guard
                </span>
                <span className="px-2.5 py-1 rounded-md border border-slate-700/80 bg-[#080C14]/70 text-[#34D399]">
                  5:00 AM IST Reset
                </span>
              </div>
            </div>

            <div className="md:col-span-2 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#22D3EE]/15 border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE]">
                <Code2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">Isolated Coding Arena</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Practice campus coding problems with hidden test cases executed inside a timeout-guarded Web Worker sandbox.
              </p>
            </div>

            <div className="md:col-span-2 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA]">
                <FileCheck2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">Company Mock Exams</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Configurable sectional timers for TCS, Infosys, Wipro, Deloitte &amp; HCLTech with transparent pattern sources.
              </p>
            </div>

            <div className="md:col-span-2 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#FB7185]/15 border border-[#FB7185]/30 flex items-center justify-center text-[#FB7185]">
                <Target className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">Error Track Analysis</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Evidence-based diagnostics separating Rushed, Time Pressure, Concept Gap &amp; Trap errors with spaced repetition.
              </p>
            </div>

            <div className="md:col-span-2 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#34D399]/15 border border-[#34D399]/30 flex items-center justify-center text-[#34D399]">
                <Mic className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">Speaking &amp; Essay Guard</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Live filler detector, JAM &amp; HR timers, plus a Wipro-style 200–260 word formal essay checker.
              </p>
            </div>

            <div className="md:col-span-3 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/30 flex items-center justify-center text-[#818CF8]">
                <Layers className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">4-Phase adaptive mastery</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Unlock Foundation → Standard → Hard → Elite progressively as your verified accuracy reaches 70%+, with calibrated solve-time targets per phase.
              </p>
            </div>

            <div className="md:col-span-3 glass-panel rounded-2xl p-6 hover:-translate-y-0.5 transition duration-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#FBBF24]/15 border border-[#FBBF24]/30 flex items-center justify-center text-[#FBBF24]">
                <TrendingUp className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#F1F5F9]">Cross-device cloud sync</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Offline-resilient attempt queueing and session restoration keep your streaks, mock reports, and weak-topic plans synced between phone and laptop.
              </p>
            </div>
          </div>
        </section>

        {/* Ascending 4-Phase Dimensional Roadmap */}
        <section id="phases" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 lg:pb-28 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#22D3EE] mb-2">
                Adaptive progression
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F9]">
                Four ascending phases to drive-ready mastery
              </h2>
            </div>
            <span className="text-xs text-[#94A3B8]">70% accuracy unlocks the next tier</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            {PHASES.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl border bg-gradient-to-b ${p.accent} bg-[#101827]/90 p-5 space-y-2.5 shadow-xl shadow-black/40 hover:-translate-y-1 transition duration-200 ${p.height}`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#F1F5F9] font-semibold px-2 py-0.5 rounded bg-slate-800/80">{p.id}</span>
                  <span className="text-[#94A3B8]">{p.target}</span>
                </div>
                <div className="font-display text-base font-semibold text-[#F1F5F9]">{p.name}</div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Target Companies */}
        <section id="companies" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="glass-panel rounded-2xl px-6 py-9 text-center space-y-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8]">
              Calibrated for top 2027 campus drives
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-display text-sm sm:text-base font-semibold text-[#F1F5F9]/90">
              {COMPANIES.map((c) => (
                <span key={c} className="tracking-tight">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-24 text-center space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
            Ready for today’s fresh set?
          </h2>
          <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
            Sign in with Google in one click, set your campus drive date, and start tracking measurable readiness today.
          </p>
          <button
            type="button"
            onClick={() => openModal('signup')}
            className="min-h-[44px] px-7 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium shadow-lg shadow-indigo-500/25 transition inline-flex items-center gap-2"
          >
            Create free account <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/70 py-7 bg-[#080C14]/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <span className="inline-flex items-center gap-2 font-display font-medium text-[#F1F5F9]">
            <Compass className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" /> Placement Quest
          </span>
          <span>Obsidian Intelligence · Daily reset at 5:00 AM IST</span>
        </div>
      </footer>

      {/* Frosted-Glass Auth Modal */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-[#080C14]/75 backdrop-blur-md"
          onClick={() => setAuthOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Reset password' : 'Sign in'}
            className="relative w-full max-w-[410px] rounded-2xl border border-slate-700/70 bg-[#101827]/95 p-6 shadow-2xl shadow-black/70 backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={modalCloseRef}
              type="button"
              onClick={() => setAuthOpen(false)}
              className="absolute right-4 top-4 min-h-[34px] min-w-[34px] rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-slate-800/70 transition"
              aria-label="Close authentication modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#6366F1] to-[#22D3EE] text-[#080C14] flex items-center justify-center">
                <Compass className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  {mode === 'forgot'
                    ? 'Reset your password'
                    : mode === 'signup'
                    ? 'Create your account'
                    : 'Welcome back'}
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  {mode === 'forgot'
                    ? 'We will email you a recovery link'
                    : mode === 'signup'
                    ? 'Start your daily placement streak'
                    : 'Sign in to continue practicing'}
                </p>
              </div>
            </div>

            {message && (
              <div
                role="alert"
                className={`mb-4 rounded-lg px-3 py-2 text-xs border ${
                  message.type === 'error'
                    ? 'border-[#FB7185]/40 bg-[#FB7185]/10 text-[#FB7185]'
                    : 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full min-h-[42px] rounded-lg border border-slate-700/80 bg-[#172337]/80 hover:bg-[#172337] text-xs font-medium text-[#F1F5F9] inline-flex items-center justify-center gap-2.5 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8.7 12 .7 7.4.7 3.5 3.3 1.6 7.1l3.6 2.8C6.1 7.1 8.8 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                <path fill="#FBBC05" d="M5.2 14.1c-.2-.6-.4-1.3-.4-2.1s.1-1.4.4-2.1L1.6 7.1C.6 9.1 0 11.4 0 14s.6 4.9 1.6 6.9l3.6-2.8z" />
                <path fill="#34A853" d="M12 23.3c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.2 0-5.9-2.1-6.8-5l-3.6 2.8C3.5 20.7 7.4 23.3 12 23.3z" />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-wider text-[#94A3B8]">
              <span className="flex-1 h-px bg-slate-800" />
              or email
              <span className="flex-1 h-px bg-slate-800" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <label className="block">
                  <span className="text-xs font-medium text-[#F1F5F9] block mb-1">Full name</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-700/80 bg-[#080C14]/80 text-sm text-[#F1F5F9] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                  />
                </label>
              )}
              <label className="block">
                <span className="text-xs font-medium text-[#F1F5F9] block mb-1">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav.sharma@example.com"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-700/80 bg-[#080C14]/80 text-sm text-[#F1F5F9] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                />
              </label>
              {mode !== 'forgot' && (
                <label className="block">
                  <span className="flex items-center justify-between text-xs font-medium text-[#F1F5F9] mb-1">
                    <span>Password</span>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot')
                          setMessage(null)
                        }}
                        className="text-[11px] font-medium text-[#22D3EE] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-700/80 bg-[#080C14]/80 text-sm text-[#F1F5F9] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[42px] rounded-lg bg-[#6366F1] hover:bg-[#5558E6] text-white text-xs font-medium disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition mt-1"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'forgot'
                      ? 'Send reset link'
                      : mode === 'signup'
                      ? 'Create account'
                      : 'Sign in'}{' '}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-[#94A3B8]">
              {mode === 'forgot' ? (
                <>
                  Remembered your password?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin')
                      setMessage(null)
                    }}
                    className="text-[#22D3EE] font-medium hover:underline"
                  >
                    Back to sign in
                  </button>
                </>
              ) : (
                <>
                  {mode === 'signup' ? 'Already have an account? ' : 'New to Placement Quest? '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signup' ? 'signin' : 'signup')
                      setMessage(null)
                    }}
                    className="text-[#22D3EE] font-medium hover:underline"
                  >
                    {mode === 'signup' ? 'Sign in' : 'Create account'}
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
