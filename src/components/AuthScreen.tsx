import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Loader2, Menu, X } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { ThemeToggle } from './ThemeToggle'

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

const MODULES = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    kicker: 'Module 01 · Focus',
    title: 'Prioritized daily workspace',
    desc: 'Elevates today’s recommended drill first, pairs it with a compact 7×4 calendar activity grid, and keeps streak, XP, accuracy, and drive countdown readable at a glance.',
    rows: [
      ['Primary focus', 'Quant · Spaced review'],
      ['Calendar grid', '28-day IST tracker'],
      ['Session safety', 'Auto-saved on refresh'],
    ],
  },
  {
    id: 'practice',
    label: 'Practice Arena',
    kicker: 'Module 02 · Drills',
    title: 'Adaptive Practice Arena',
    desc: 'Keyboard-first (1–4 answer, Enter next) with strict AI schema validation, numeric-template duplicate blocking, and a verified fallback bank when APIs fail.',
    rows: [
      ['Validation', 'Schema + answer check'],
      ['Deduplication', 'Template similarity guard'],
      ['Controls', 'Keys 1–4 · Enter next'],
    ],
  },
  {
    id: 'coding',
    label: 'Coding Arena',
    kicker: 'Module 03 · Execution',
    title: 'Isolated Coding Arena',
    desc: 'Write and execute JavaScript inside a dedicated Web Worker with shadowed network APIs, a 2.5s timeout guard, and visible plus hidden test assertions.',
    rows: [
      ['Runtime', 'Isolated Web Worker'],
      ['Safety limit', '2.5s timeout · 8 KB cap'],
      ['Editor font', 'JetBrains Mono'],
    ],
  },
  {
    id: 'errors',
    label: 'Error Analysis',
    kicker: 'Module 04 · Diagnostics',
    title: 'Evidence-based Error Track',
    desc: 'Classifies recurring mistakes only when sufficient attempt evidence exists, paired with spaced repetition queues and topic mastery scores.',
    rows: [
      ['Classification', 'Evidence-gated only'],
      ['Scheduling', 'Spaced repetition queue'],
      ['Insights', 'Step-by-step + traps'],
    ],
  },
  {
    id: 'mocks',
    label: 'Company Mocks',
    kicker: 'Module 05 · Simulation',
    title: 'Company Mock Exams',
    desc: 'Sectional timers and scoring reports for TCS, Infosys, Wipro, Deloitte, and HCLTech — clearly distinguishing documented patterns from AI simulations.',
    rows: [
      ['Recruiters', 'TCS · Infosys · Wipro · Deloitte · HCL'],
      ['Timers', 'Sectional countdowns'],
      ['Transparency', 'Source dates included'],
    ],
  },
]

const PHASES = [
  { num: '01', name: 'P1 Foundation', pace: '45s / Q', desc: 'Clean conceptual clarity on core aptitude, grammar, and CS fundamentals.' },
  { num: '02', name: 'P2 Standard', pace: '60s / Q', desc: 'Multi-step TCS NQT & Wipro pattern reasoning with realistic distractors.' },
  { num: '03', name: 'P3 Hard', pace: '75s / Q', desc: 'Deloitte & TCS Advanced edge-case traps paced under timed pressure.' },
  { num: '04', name: 'P4 Elite', pace: '90s / Q', desc: 'Infosys DSE / SP level synthesis and high-speed analytical mastery.' },
]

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
  const [activeMod, setActiveMod] = useState(0)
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
          text: 'Password reset link sent. Check your inbox and spam folder.',
        })
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: fullName.trim() || email.split('@')[0] },
            emailRedirectTo: window.location.origin,
          },
        })
        if (error) throw error
        setMessage({
          type: 'success',
          text: 'Account created. Confirm your email if prompted, or sign in directly.',
        })
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) throw error
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Authentication failed. Try again.' })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setMessage(null)
    if (!isSupabaseConfigured || !supabase) {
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
      setLoading(false)
    }
  }

  const currentMod = MODULES[activeMod]

  return (
    <div className="min-h-screen bg-surface-bg text-ink-primary flex flex-col">
      {/* Slim Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface-bg">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5 text-[13px] font-medium tracking-tight text-ink-primary">
            <span className="w-[14px] h-[14px] border border-brand rotate-45 relative inline-block shrink-0" aria-hidden="true">
              <span className="absolute inset-[3px] bg-brand block" />
            </span>
            <span>Placement Quest</span>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs text-ink-secondary">
            <a href="#product" className="hover:text-ink-primary transition-colors">Product</a>
            <a href="#journey" className="hover:text-ink-primary transition-colors">Journey</a>
            <a href="#intelligence" className="hover:text-ink-primary transition-colors">Intelligence</a>
            <button type="button" onClick={() => openModal('signin')} className="hover:text-ink-primary transition-colors">
              Sign in
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            <button type="button" onClick={() => openModal('signup')} className="btn-primary h-9 px-4 text-xs font-medium">
              Begin preparation
            </button>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="btn-secondary h-9 w-9 inline-flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-line bg-surface-bg px-5 py-4 space-y-3">
            <div className="flex flex-col text-sm text-ink-secondary">
              <a href="#product" onClick={() => setMobileMenuOpen(false)} className="py-2 border-b border-line hover:text-ink-primary">Product</a>
              <a href="#journey" onClick={() => setMobileMenuOpen(false)} className="py-2 border-b border-line hover:text-ink-primary">Journey</a>
              <a href="#intelligence" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-ink-primary">Intelligence</a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={() => openModal('signin')} className="btn-secondary h-10 text-xs font-medium">Sign in</button>
              <button type="button" onClick={() => openModal('signup')} className="btn-primary h-10 text-xs font-medium">Begin</button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Saved-Session Confirmation Banner (Never auto-enters without permission) */}
        {pendingAccount && onContinuePending && onDismissPending && (
          <section aria-label="Saved session confirmation" className="border-b border-line bg-surface-secondary">
            <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-brand">
                  Saved session found
                </div>
                <p className="text-sm font-medium text-ink-primary truncate mt-0.5">
                  {pendingAccount.name}{' '}
                  <span className="font-mono text-xs text-ink-secondary">
                    · {pendingAccount.email} · {pendingAccount.isDemo ? 'Local preview' : 'Supabase cloud'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={onDismissPending} className="btn-secondary h-9 px-3.5 text-xs font-medium">
                  Sign out / Switch
                </button>
                <button
                  type="button"
                  onClick={onContinuePending}
                  className="btn-primary h-9 px-4 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  Continue <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Scene 1 — Product Reveal */}
        <section className="studio-hero border-b border-line">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24 grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-10 items-center">
            <div className="space-y-6">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
                Campus Drive OS · 2027
              </div>

              <h1 className="font-display text-[36px] sm:text-[48px] xl:text-[54px] font-medium leading-[1.04] tracking-[-0.03em] text-ink-primary">
                Your next chapter.
                <em className="block font-editorial italic font-normal text-[1.12em] text-brand mt-1">
                  Starts with preparation.
                </em>
              </h1>

              <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.65] max-w-[44ch]">
                Practice adaptive aptitude sets, sit documented company mock exams, execute code inside an isolated
                worker, and inspect evidence-based error trends — inside one focused workspace.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => openModal('signup')}
                  className="btn-primary h-11 px-6 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                >
                  Enter Placement Quest <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="font-mono text-[11px] text-ink-secondary">
                  Resets daily · 05:00 IST
                </span>
              </div>
            </div>

            {/* Realistic Dimensional Product Presentation (no abstract shapes) */}
            <div className="device-stage" aria-label="Placement Quest workspace preview">
              <div className="device-bezel">
                <div className="rounded-[10px] bg-surface-secondary overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-line bg-surface-elevated font-mono text-[10.5px] text-ink-secondary">
                    <span>Placement Quest · Workspace</span>
                    <span>Live sync · 05:00 IST</span>
                  </div>
                  <div className="grid sm:grid-cols-[135px_1fr] min-h-[260px]">
                    <div className="hidden sm:block border-r border-line bg-surface-bg p-3 text-[11px] text-ink-secondary space-y-1">
                      <div className="px-2 py-1 rounded bg-surface-elevated text-ink-primary font-medium">Dashboard</div>
                      <div className="px-2 py-1">Practice Arena</div>
                      <div className="px-2 py-1">Company Mocks</div>
                      <div className="px-2 py-1">Coding Arena</div>
                      <div className="px-2 py-1">Error Analysis</div>
                      <div className="px-2 py-1">Study Planner</div>
                    </div>
                    <div className="p-5 flex flex-col justify-between gap-5">
                      <div>
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-secondary mb-2">
                          Today’s Recommended Focus
                        </div>
                        <div className="border border-brand-line bg-brand-muted rounded-md p-3.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[13px] font-medium text-ink-primary">
                              Quantitative Aptitude · Spaced Review
                            </div>
                            <div className="font-mono text-[10.5px] text-ink-secondary mt-0.5">
                              Adaptive difficulty · Keys 1–4
                            </div>
                          </div>
                          <span className="font-mono text-[11px] text-brand shrink-0">Start →</span>
                        </div>
                      </div>

                      <div className="border-t border-line pt-4 grid grid-cols-3 gap-3 font-mono">
                        <div>
                          <div className="text-[9.5px] uppercase tracking-[0.08em] text-ink-secondary">Phases</div>
                          <div className="text-base font-medium text-ink-primary mt-0.5">P1–P4</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] uppercase tracking-[0.08em] text-ink-secondary">Mocks</div>
                          <div className="text-base font-medium text-ink-primary mt-0.5">5 firms</div>
                        </div>
                        <div>
                          <div className="text-[9.5px] uppercase tracking-[0.08em] text-ink-secondary">Runner</div>
                          <div className="text-base font-medium text-status-success mt-0.5">Worker</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scene 2 — Inside Placement Quest */}
        <section id="product" className="border-b border-line">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-secondary">
                  Scene 02 · Inside Placement Quest
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-ink-primary mt-1">
                  Real modules, one coherent interface.
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Application modules">
                {MODULES.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={activeMod === idx}
                    onClick={() => setActiveMod(idx)}
                    className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                      activeMod === idx
                        ? 'border-brand bg-brand-muted text-ink-primary'
                        : 'border-line text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-line rounded-lg bg-surface-secondary p-6 sm:p-8 grid lg:grid-cols-[0.82fr_1.18fr] gap-8 items-center">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-brand">
                  {currentMod.kicker}
                </div>
                <h3 className="font-display text-xl font-medium text-ink-primary mt-2 mb-3">
                  {currentMod.title}
                </h3>
                <p className="text-[13.5px] text-ink-secondary leading-[1.65]">{currentMod.desc}</p>
              </div>

              <div className="border border-line rounded-md bg-surface-bg p-5 font-mono text-xs">
                <div className="flex justify-between text-[10px] uppercase tracking-[0.1em] text-ink-secondary border-b border-line pb-2.5 mb-3">
                  <span>Active Architecture</span>
                  <span>Placement Quest v2</span>
                </div>
                <div className="divide-y divide-line">
                  {currentMod.rows.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2.5">
                      <span className="text-ink-secondary">{k}</span>
                      <span className="text-ink-primary text-right">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scene 3 — The Preparation Journey */}
        <section id="journey" className="border-b border-line bg-surface-secondary">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-secondary">
              Scene 03 · The Preparation Journey
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-ink-primary mt-1 mb-6">
              Four calibrated phases — no filler cards.
            </h2>

            <div className="border-t border-line divide-y divide-line">
              {PHASES.map((p) => (
                <div
                  key={p.num}
                  className="py-5 grid sm:grid-cols-[56px_190px_1fr_auto] gap-2 sm:gap-6 items-baseline text-sm"
                >
                  <span className="font-mono text-xs text-brand">{p.num}</span>
                  <span className="font-medium text-ink-primary">{p.name}</span>
                  <span className="text-[13px] text-ink-secondary">{p.desc}</span>
                  <span className="font-mono text-[11px] text-ink-secondary whitespace-nowrap">{p.pace}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Scene 4 — Product Intelligence */}
        <section id="intelligence" className="border-b border-line">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 sm:py-16 grid md:grid-cols-3 gap-8">
            <div className="border-t border-line pt-4">
              <div className="font-mono text-[10.5px] text-brand uppercase tracking-[0.1em]">01 · Capture</div>
              <h3 className="text-base font-medium text-ink-primary mt-2 mb-1.5">Evidence before labels</h3>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                Every attempt records accuracy, solving time, and difficulty. Mistakes are never labeled arbitrarily without supporting history.
              </p>
            </div>
            <div className="border-t border-line pt-4">
              <div className="font-mono text-[10.5px] text-brand uppercase tracking-[0.1em]">02 · Adapt</div>
              <h3 className="text-base font-medium text-ink-primary mt-2 mb-1.5">Spaced repetition</h3>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                Weak concepts resurface automatically with numeric-template deduplication so you practice reasoning instead of memorized numbers.
              </p>
            </div>
            <div className="border-t border-line pt-4">
              <div className="font-mono text-[10.5px] text-brand uppercase tracking-[0.1em]">03 · Reset</div>
              <h3 className="text-base font-medium text-ink-primary mt-2 mb-1.5">05:00 AM IST cycle</h3>
              <p className="text-[13px] text-ink-secondary leading-relaxed">
                Daily targets and streaks roll over cleanly at 5:00 AM IST without deleting historical records or breaking incomplete practice sessions.
              </p>
            </div>
          </div>
        </section>

        {/* Scene 5 — Final Invitation */}
        <section className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 sm:py-16 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-ink-primary">
              Prepared, not rushed.{' '}
              <em className="font-editorial italic font-normal text-brand text-[1.1em]">Begin today.</em>
            </h2>
            <p className="text-[13px] text-ink-secondary mt-1.5">
              Same Obsidian Cinema design system and theme preference across landing page and workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal('signup')}
            className="btn-primary h-11 px-6 text-xs sm:text-sm font-medium inline-flex items-center gap-2 shrink-0"
          >
            Create free account <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </main>

      <footer className="border-t border-line py-5">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-ink-secondary">
          <span>Placement Quest · Campus Drive OS</span>
          <span>Unified dark &amp; warm platinum tokens</span>
        </div>
      </footer>

      {/* Auth Modal */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setAuthOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="w-full max-w-md rounded-lg bg-surface-secondary border border-line p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-line pb-4 mb-5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-brand">
                  Account Access
                </div>
                <h2 id="auth-modal-title" className="font-display text-lg font-medium text-ink-primary mt-0.5">
                  {mode === 'signup'
                    ? 'Create account'
                    : mode === 'signin'
                    ? 'Sign in to workspace'
                    : 'Reset password'}
                </h2>
              </div>
              <button
                ref={modalCloseRef}
                type="button"
                onClick={() => setAuthOpen(false)}
                aria-label="Close authentication modal"
                className="btn-secondary h-8 w-8 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 border border-line rounded p-0.5 mb-5 bg-surface-bg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setMessage(null) }}
                  className={`py-1.5 rounded-sm transition-colors ${
                    mode === 'signin' ? 'bg-surface-elevated text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setMessage(null) }}
                  className={`py-1.5 rounded-sm transition-colors ${
                    mode === 'signup' ? 'bg-surface-elevated text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Sign up
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-ink-secondary mb-1.5">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Abhiram Krishna"
                    className="w-full h-10 px-3 rounded border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-ink-secondary mb-1.5">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full h-10 px-3 rounded border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-secondary">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => { setMode('forgot'); setMessage(null) }}
                        className="text-[11px] text-brand hover:underline"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-10 px-3 rounded border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
                  />
                </div>
              )}

              {message && (
                <div
                  role="status"
                  className={`rounded border px-3 py-2 text-xs ${
                    message.type === 'success'
                      ? 'border-status-success/50 text-status-success bg-surface-bg'
                      : 'border-status-error/50 text-status-error bg-surface-bg'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full h-10 text-xs font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'}
              </button>
            </form>

            {mode !== 'forgot' && (
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="btn-secondary w-full h-10 text-xs font-medium mt-3"
              >
                Continue with Google
              </button>
            )}

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setMode('signin'); setMessage(null) }}
                className="w-full mt-3 text-xs text-ink-secondary hover:text-ink-primary"
              >
                Back to sign in
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
