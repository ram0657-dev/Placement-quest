import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Layers,
  Loader2,
  Mic,
  RefreshCw,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

interface AuthScreenProps {
  onDemoLogin: (name: string) => void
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
  { id: 'P1', name: 'Foundation', target: '45s / Q', desc: 'Core concepts & clean logic without trivial arithmetic.' },
  { id: 'P2', name: 'Standard', target: '60s / Q', desc: 'Multi-step TCS NQT & Wipro level deductions with distractors.' },
  { id: 'P3', name: 'Hard', target: '75s / Q', desc: 'TCS Advanced, Deloitte & edge-case traps under time pressure.' },
  { id: 'P4', name: 'Elite', target: '90s / Q', desc: 'Infosys DSE / SP & GCC-grade critical thinking mastery.' },
]

const COMPANIES = ['TCS NQT', 'Infosys DSE / SP', 'Deloitte', 'Wipro Turbo', 'HCLTech GET', 'GCC & AI Roles']

export const AuthScreen: React.FC<AuthScreenProps> = ({ onDemoLogin }) => {
  const [authOpen, setAuthOpen] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [demoPick, setDemoPick] = useState<number | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openModal = (nextMode: 'signin' | 'signup' | 'forgot') => {
    setMode(nextMode)
    setMessage(null)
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
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#070709] text-zinc-950 dark:text-zinc-50 relative overflow-x-clip">
      {/* Ambient top glow & architectural grid */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[620px] opacity-80 dark:opacity-55"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% -8%, rgba(37,99,235,0.22), rgba(59,130,246,0.06) 45%, transparent 72%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.28] dark:opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(113,113,122,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(113,113,122,0.18) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 75% 55% at 50% 18%, black 15%, transparent 78%)',
        }}
      />

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/70 dark:border-zinc-800/70 bg-[#fafafa]/80 dark:bg-[#070709]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Compass className="w-4 h-4" strokeWidth={2} />
            </div>
            <span className="text-sm font-semibold tracking-tight">Placement Quest</span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-600 dark:text-zinc-400">
            <a href="#features" className="hover:text-zinc-950 dark:hover:text-zinc-50 transition">
              Features
            </a>
            <a href="#phases" className="hover:text-zinc-950 dark:hover:text-zinc-50 transition">
              Prep Phases
            </a>
            <a href="#companies" className="hover:text-zinc-950 dark:hover:text-zinc-50 transition">
              2027 Drives
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openModal('signin')}
              className="h-8 px-3 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition"
            >
              Sign in
            </button>
            <button
              onClick={() => openModal('signup')}
              className="h-8 px-3.5 rounded-lg bg-zinc-950 dark:bg-zinc-50 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90 transition inline-flex items-center gap-1.5"
            >
              Start free <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-5 pt-20 pb-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 backdrop-blur mb-7">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Built for 2027 Campus Drives · Fresh AI sets every 5:00 AM
          </div>

          <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] leading-[1.05] text-zinc-950 dark:text-zinc-50">
            Crack your campus drive.
            <br />
            <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent">
              Not the same sample questions.
            </span>
          </h1>

          <p className="max-w-xl mx-auto mt-5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Daily AI-generated aptitude, verbal, and Core CS drills calibrated to your preparation phase — with
            automatic error tracking, step-by-step explanations, and instant sync across phone and laptop.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => openModal('signup')}
              className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm shadow-blue-600/20 inline-flex items-center gap-2 transition"
            >
              Get started free <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={handleGoogle}
              className="h-10 px-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900 text-sm font-medium inline-flex items-center gap-2.5 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8.7 12 .7 7.4.7 3.5 3.3 1.6 7.1l3.6 2.8C6.1 7.1 8.8 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.2 14.1c-.2-.6-.4-1.3-.4-2.1s.1-1.4.4-2.1L1.6 7.1C.6 9.1 0 11.4 0 14s.6 4.9 1.6 6.9l3.6-2.8z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.3c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.2 0-5.9-2.1-6.8-5l-3.6 2.8C3.5 20.7 7.4 23.3 12 23.3z"
                />
              </svg>
              Continue with Google
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> 100% free forever
            </span>
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-blue-500" /> Daily 5:00 AM reset
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-zinc-400" /> Mobile + laptop synced
            </span>
          </div>
        </section>

        {/* Interactive Product Preview */}
        <section className="max-w-5xl mx-auto px-5 pb-20">
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-[#0e0e11]/95 shadow-2xl shadow-zinc-950/5 dark:shadow-black/60 overflow-hidden backdrop-blur">
            {/* Window Chrome */}
            <div className="px-4 py-2.5 border-b border-zinc-200/70 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-500">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="ml-2 text-zinc-400">Try a live exam-grade question</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI Daily Set
                </span>
                <span className="hidden sm:inline px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800">
                  {DEMO_Q.phase}
                </span>
              </div>
            </div>

            {/* Interactive Question + Error Track Side Panel */}
            <div className="grid lg:grid-cols-[1.55fr_1fr] divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/70 dark:divide-zinc-800/80">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">{DEMO_Q.tag}</span>
                  <span className="font-mono text-zinc-400 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> target 75s
                  </span>
                </div>

                <p className="text-sm sm:text-[15px] font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                  {DEMO_Q.prompt}
                </p>

                <div className="grid sm:grid-cols-2 gap-2">
                  {DEMO_Q.options.map((opt, idx) => {
                    const chosen = demoPick === idx
                    const right = idx === DEMO_Q.answer
                    let cls =
                      'border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 bg-zinc-50/70 dark:bg-zinc-950/50'
                    if (demoPick !== null) {
                      if (right)
                        cls =
                          'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                      else if (chosen)
                        cls =
                          'border-rose-500/60 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                      else cls = 'border-zinc-200/50 dark:border-zinc-800/50 opacity-45'
                    }
                    return (
                      <button
                        key={opt}
                        onClick={() => setDemoPick(idx)}
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 transition ${cls}`}
                      >
                        <span>
                          <span className="font-mono text-zinc-400 mr-2">{idx + 1}</span>
                          {opt}
                        </span>
                        {demoPick !== null && right && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                        {demoPick !== null && chosen && !right && <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                      </button>
                    )
                  })}
                </div>

                {demoPick !== null && (
                  <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed flex flex-col gap-2">
                    <div>
                      <span className="font-semibold text-zinc-950 dark:text-zinc-50">Explanation: </span>
                      {DEMO_Q.explanation}
                    </div>
                    <button
                      onClick={() => openModal('signup')}
                      className="self-start text-blue-600 dark:text-blue-400 font-medium hover:underline inline-flex items-center gap-1"
                    >
                      Unlock your daily personalized set <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Error Track Snapshot */}
              <div className="p-6 bg-zinc-50/50 dark:bg-zinc-950/35 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Error Track Analysis
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">Preview</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3">
                    <div className="text-[10px] font-mono text-zinc-400">Avg Solve Speed</div>
                    <div className="text-base font-semibold font-mono mt-0.5 tabular-nums">41s</div>
                  </div>
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3">
                    <div className="text-[10px] font-mono text-zinc-400">Active Streak</div>
                    <div className="text-base font-semibold font-mono mt-0.5 inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-amber-500" /> 12d
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    Auto-Detected Weak Topics
                  </div>
                  {[
                    { name: 'SQL · Indexing Traps', pct: 62, color: 'bg-rose-500' },
                    { name: 'Seating · Circular', pct: 48, color: 'bg-amber-500' },
                    { name: 'Profit & Loss · Discounts', pct: 35, color: 'bg-blue-500' },
                  ].map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-700 dark:text-zinc-300">{item.name}</span>
                        <span className="font-mono text-zinc-400">{item.pct}% err</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Every mistake is saved to your personal log so tomorrow’s AI set automatically drills where you lost points.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Feature Grid */}
        <section id="features" className="max-w-5xl mx-auto px-5 pb-20 space-y-8">
          <div className="max-w-xl">
            <div className="text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
              Why it feels different
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Built to sharpen critical thinking, speed, and accuracy.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              {
                icon: Sparkles,
                title: 'Unique AI sets every day',
                desc: 'Different exam-grade questions generated per user so nobody memorizes stale sample banks. Resets cleanly at 5:00 AM.',
              },
              {
                icon: Layers,
                title: '4-Phase difficulty ramp',
                desc: 'Move from Foundation to Elite DSE/SP difficulty as your preparation matures, with tighter target solve times per phase.',
              },
              {
                icon: Target,
                title: 'Error Track Analysis',
                desc: 'Every attempt logs your exact speed and error type — Rushed, Time Pressure, Concept Gap, or Trap — with step-by-step explanations.',
              },
              {
                icon: Mic,
                title: 'Speaking & Wipro Essay Guard',
                desc: 'Live mic filler detector, JAM & HR timers, plus a 200–260 word formal essay checker that flags contractions instantly.',
              },
              {
                icon: Smartphone,
                title: 'Cross-device cloud sync',
                desc: 'Solve quick aptitude drills on your phone between lectures and review full analytics on your laptop seamlessly.',
              },
              {
                icon: TrendingUp,
                title: '2027 Drive intelligence',
                desc: 'Fresh company patterns, skill demand reports, and AI-era fresher insights updated automatically every morning.',
              },
            ].map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#101013] p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition space-y-3"
                >
                  <div className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <Icon className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{f.title}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* 4-Phase Preparation Strip */}
        <section id="phases" className="max-w-5xl mx-auto px-5 pb-20 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
                Adaptive progression
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Four phases to drive-ready mastery</h2>
            </div>
            <span className="text-xs text-zinc-500">Switch phases anytime inside Practice Arena</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PHASES.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#101013] p-5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">{p.id}</span>
                  <span className="text-zinc-400">{p.target}</span>
                </div>
                <div className="text-sm font-semibold">{p.name}</div>
                <p className="text-xs text-zinc-500 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Target Companies */}
        <section id="companies" className="max-w-5xl mx-auto px-5 pb-20">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-[#0e0e11] px-6 py-8 text-center space-y-5">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Calibrated for top 2027 campus drives
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {COMPANIES.map((c) => (
                <span key={c} className="tracking-tight">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-4xl mx-auto px-5 pb-24 text-center space-y-5">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Ready for today’s fresh set?
          </h2>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            Sign in with Google in one click, set your campus drive date, and start tracking real progress today.
          </p>
          <button
            onClick={() => openModal('signup')}
            className="h-10 px-6 rounded-xl bg-zinc-950 dark:bg-zinc-50 text-white dark:text-zinc-950 text-sm font-medium hover:opacity-90 transition inline-flex items-center gap-2"
          >
            Create free account <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/70 dark:border-zinc-800/70 py-6">
        <div className="max-w-5xl mx-auto px-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-blue-600" /> Placement Quest
          </span>
          <span>Built for focused campus drive preparation · Daily reset at 5:00 AM</span>
        </div>
      </footer>

      {/* Auth Modal */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setAuthOpen(false)}
        >
          <div
            className="relative w-full max-w-[400px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setAuthOpen(false)}
              className="absolute right-4 top-4 p-1 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  {mode === 'signup' ? 'Create your account' : 'Welcome back'}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  {mode === 'signup' ? 'Start your daily placement streak' : 'Sign in to continue practicing'}
                </p>
              </div>
            </div>

            {message && (
              <div
                className={`mb-4 rounded-lg px-3 py-2 text-xs border ${
                  message.type === 'error'
                    ? 'border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                    : 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-2.5 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8.7 12 .7 7.4.7 3.5 3.3 1.6 7.1l3.6 2.8C6.1 7.1 8.8 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.2 14.1c-.2-.6-.4-1.3-.4-2.1s.1-1.4.4-2.1L1.6 7.1C.6 9.1 0 11.4 0 14s.6 4.9 1.6 6.9l3.6-2.8z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.3c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.2 0-5.9-2.1-6.8-5l-3.6 2.8C3.5 20.7 7.4 23.3 12 23.3z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-wider text-zinc-400">
              <span className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
              or email
              <span className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <label className="block">
                  <span className="text-xs font-medium block mb-1">Full name</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </label>
              )}
              <label className="block">
                <span className="text-xs font-medium block mb-1">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav.sharma@example.com"
                  className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </label>
              {mode !== 'forgot' && (
                <label className="block">
                  <span className="flex items-center justify-between text-xs font-medium mb-1">
                    <span>Password</span>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot')
                          setMessage(null)
                        }}
                        className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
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
                    className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 rounded-lg bg-zinc-950 dark:bg-zinc-50 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition mt-1"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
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

            <p className="mt-4 text-center text-xs text-zinc-500">
              {mode === 'forgot' ? (
                <>
                  Remembered your password?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin')
                      setMessage(null)
                    }}
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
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
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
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
