import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Loader2, Menu, X } from 'lucide-react'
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

const DEMO_Q = {
  tag: 'SPECIMEN · QUANT / P3 HARD',
  target: 'TARGET 75s',
  prompt:
    'A shopkeeper marks up an item by 40% above cost price and applies successive discounts of 15% and 10%. What is the net profit percentage?',
  options: ['15.0% profit', '7.1% profit', '10.6% profit', '2.8% loss'],
  answer: 1,
  explanation: '100 → 140 × 0.85 = 119 → 119 × 0.90 = 107.1. Net profit = 7.1%.',
}

const CHAPTERS = [
  {
    num: '01',
    title: 'Adaptive phases',
    body: 'P1 Foundation through P4 Elite shift automatically from recent accuracy and solving speed — without manual toggling.',
  },
  {
    num: '02',
    title: 'Verified mock patterns',
    body: 'Timed sectional exams for TCS, Infosys, Wipro, Deloitte, and HCLTech with explicit source dates and simulation labels.',
  },
  {
    num: '03',
    title: 'Isolated coding runner',
    body: 'Execute JavaScript solutions inside a timeout-guarded Web Worker against visible and hidden test cases.',
  },
  {
    num: '04',
    title: 'Evidence-based errors',
    body: 'Spaced repetition and mistake classification run only when sufficient attempt history exists to support them.',
  },
]

const COMPANIES = [
  { name: 'TCS NQT', track: 'Numerical, Reasoning, Verbal, Coding', status: 'Pattern documented' },
  { name: 'Infosys SE / DSE / SP', track: 'Logical, Mathematical, Pseudocode, Verbal', status: 'Pattern documented' },
  { name: 'Wipro Elite NTH', track: 'Aptitude, Written Comm (200–260w), Coding', status: 'Pattern documented' },
  { name: 'Deloitte NLA', track: 'Quants, Logical, Language, Computer Fundamentals', status: 'Pattern documented' },
  { name: 'HCLTech GET', track: 'Quantitative, Logical, Verbal, Technical MCQs', status: 'Pattern documented' },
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
  const [demoPick, setDemoPick] = useState<number | null>(1)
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

  return (
    <div className="min-h-screen bg-surface-bg text-ink-primary flex flex-col">
      {/* Hairline Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface-bg">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-ink-primary">
            <span className="w-[18px] h-[18px] border border-ink-primary relative inline-block shrink-0" aria-hidden="true">
              <span className="absolute inset-[4px] bg-brand block" />
            </span>
            <span>Placement Quest</span>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs text-ink-secondary">
            <a href="#methodology" className="hover:text-ink-primary transition-colors">
              Methodology
            </a>
            <a href="#patterns" className="hover:text-ink-primary transition-colors">
              Mock Patterns
            </a>
            <a href="#workflow" className="hover:text-ink-primary transition-colors">
              Workflow
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => openModal('signin')}
              className="btn-secondary h-9 px-3.5 text-xs font-medium"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="btn-primary h-9 px-4 text-xs font-medium"
            >
              Start session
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
              <a href="#methodology" onClick={() => setMobileMenuOpen(false)} className="py-2 border-b border-line hover:text-ink-primary">
                Methodology
              </a>
              <a href="#patterns" onClick={() => setMobileMenuOpen(false)} className="py-2 border-b border-line hover:text-ink-primary">
                Mock Patterns
              </a>
              <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-ink-primary">
                Workflow
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => openModal('signin')} className="btn-secondary h-10 text-xs font-medium">
                Sign in
              </button>
              <button type="button" onClick={() => openModal('signup')} className="btn-primary h-10 text-xs font-medium">
                Start session
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Saved-Session Confirmation Strip (Never auto-enters without permission) */}
        {pendingAccount && onContinuePending && onDismissPending && (
          <section aria-label="Saved session confirmation" className="border-b border-line bg-surface-secondary">
            <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-brand">
                  Saved session detected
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

        {/* Asymmetric 58/42 Editorial Hero + Live Interactive Specimen */}
        <section className="border-b border-line">
          <div className="max-w-[1360px] mx-auto grid lg:grid-cols-[1.16fr_0.84fr]">
            <div className="px-5 sm:px-8 py-12 lg:py-20 flex flex-col justify-between gap-10">
              <div className="flex items-center justify-between border-b border-line pb-3 font-mono text-[11px] uppercase tracking-[0.09em] text-ink-secondary">
                <span>Drive Cycle 2027</span>
                <span>Reset 05:00 IST</span>
              </div>

              <div className="space-y-6">
                <h1 className="text-[38px] sm:text-[52px] xl:text-[62px] font-medium leading-[0.98] tracking-[-0.04em] text-ink-primary">
                  Structured campus placement preparation without the noise.
                </h1>
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-[54ch]">
                  Adaptive aptitude drilling, verified exam patterns for TCS, Infosys, Wipro, Deloitte, and HCLTech,
                  an isolated coding sandbox, and evidence-based error tracking — unified in one quiet workspace.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openModal('signup')}
                  className="btn-primary h-11 px-6 text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                >
                  Open Practice Arena <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleGoogle}
                  className="btn-secondary h-11 px-5 text-xs sm:text-sm font-medium"
                >
                  Continue with Google
                </button>
                <span className="font-mono text-[11px] text-ink-secondary sm:ml-2">
                  Syncs via Supabase · Free tier
                </span>
              </div>
            </div>

            {/* Right Column: Real Interactive Specimen Question */}
            <div className="border-t lg:border-t-0 lg:border-l border-line bg-surface-secondary px-5 sm:px-8 py-10 lg:py-12 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-center justify-between border-b border-line pb-3 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-secondary">
                  <span>{DEMO_Q.tag}</span>
                  <span>{DEMO_Q.target}</span>
                </div>

                <p className="text-[15px] leading-[1.6] text-ink-primary mt-5 mb-6">
                  {DEMO_Q.prompt}
                </p>

                <div role="radiogroup" aria-label="Sample placement question options">
                  {DEMO_Q.options.map((opt, idx) => {
                    const picked = demoPick === idx
                    const isRight = idx === DEMO_Q.answer
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={picked}
                        onClick={() => setDemoPick(idx)}
                        className={`w-full text-left border-t border-line last:border-b px-3 py-3.5 flex items-center justify-between gap-3 text-[13px] transition-colors ${
                          picked
                            ? 'bg-brand-muted border-l-2 border-l-brand pl-4 text-ink-primary'
                            : 'hover:bg-surface-elevated text-ink-primary'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className={picked ? 'font-medium' : ''}>{opt}</span>
                          {picked && isRight && (
                            <span className="font-mono text-[11px] text-status-success inline-flex items-center gap-1">
                              <Check className="w-3 h-3" aria-hidden="true" /> Correct
                            </span>
                          )}
                          {picked && !isRight && (
                            <span className="font-mono text-[11px] text-status-error">
                              Try again
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-ink-secondary">{idx + 1}</span>
                      </button>
                    )
                  })}
                </div>

                {demoPick !== null && (
                  <p className="mt-4 font-mono text-[11px] leading-relaxed text-ink-secondary">
                    {demoPick === DEMO_Q.answer
                      ? DEMO_Q.explanation
                      : 'Hint: successive discounts compound multiplicatively (0.85 × 0.90), not additively.'}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-secondary">
                <span>Illustrative sample question</span>
                <span>Click any option</span>
              </div>
            </div>
          </div>
        </section>

        {/* Numbered 01–04 Methodology Strip */}
        <section id="methodology" className="border-b border-line">
          <div className="max-w-[1360px] mx-auto grid sm:grid-cols-2 lg:grid-cols-4">
            {CHAPTERS.map((ch, idx) => (
              <article
                key={ch.num}
                className={`px-5 sm:px-7 py-8 border-b sm:border-b-0 ${
                  idx < 3 ? 'lg:border-r border-line' : ''
                } ${idx % 2 === 0 ? 'sm:border-r border-line' : ''} ${
                  idx < 2 ? 'sm:border-b lg:border-b-0 border-line' : ''
                }`}
              >
                <div className="font-mono text-[11px] text-brand mb-4">{ch.num}</div>
                <h2 className="text-[15px] font-medium tracking-tight text-ink-primary mb-2">
                  {ch.title}
                </h2>
                <p className="text-[13px] leading-relaxed text-ink-secondary">{ch.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Documented Company Patterns Table */}
        <section id="patterns" className="border-b border-line bg-surface-secondary">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5 mb-2">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary">
                  02 · Mock Exam Coverage
                </div>
                <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-ink-primary mt-1">
                  Recruiter patterns inside the arena
                </h2>
              </div>
              <p className="text-xs text-ink-secondary max-w-[42ch]">
                Official published structure and AI-generated simulation drills are explicitly labeled in every mock report.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-line font-mono text-[10px] uppercase tracking-[0.08em] text-ink-secondary">
                    <th className="py-3 pr-4 font-medium">Company</th>
                    <th className="py-3 pr-4 font-medium">Exam Sections</th>
                    <th className="py-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPANIES.map((c) => (
                    <tr key={c.name} className="border-b border-line last:border-b-0">
                      <td className="py-3.5 pr-4 font-medium text-ink-primary whitespace-nowrap">{c.name}</td>
                      <td className="py-3.5 pr-4 text-ink-secondary">{c.track}</td>
                      <td className="py-3.5 text-right font-mono text-[11px] text-brand whitespace-nowrap">
                        {c.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Minimal Workflow Footer CTA */}
        <section id="workflow" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary">
              Daily cycle · 05:00 AM IST reset
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-ink-primary mt-1">
              Ready to resume your preparation queue?
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => openModal('signin')} className="btn-secondary h-10 px-4 text-xs font-medium">
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openModal('signup')}
              className="btn-primary h-10 px-5 text-xs font-medium inline-flex items-center gap-1.5"
            >
              Create free account <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-5">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-ink-secondary">
          <span>Placement Quest · Campus Drive OS</span>
          <span>Same design tokens on landing &amp; workspace</span>
        </div>
      </footer>

      {/* Flat Hairline Auth Modal */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setAuthOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="w-full max-w-md bg-surface-secondary border border-line p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-line pb-4 mb-5">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-secondary">
                  Account Access
                </div>
                <h2 id="auth-modal-title" className="text-lg font-medium tracking-tight text-ink-primary mt-0.5">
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
              <div className="grid grid-cols-2 border border-line mb-5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setMessage(null)
                  }}
                  className={`py-2 transition-colors ${
                    mode === 'signin'
                      ? 'bg-ink-primary text-surface-bg'
                      : 'bg-surface-bg text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setMessage(null)
                  }}
                  className={`py-2 border-l border-line transition-colors ${
                    mode === 'signup'
                      ? 'bg-ink-primary text-surface-bg'
                      : 'bg-surface-bg text-ink-secondary hover:text-ink-primary'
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
                    className="w-full h-10 px-3 border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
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
                  className="w-full h-10 px-3 border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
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
                        onClick={() => {
                          setMode('forgot')
                          setMessage(null)
                        }}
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
                    className="w-full h-10 px-3 border border-line bg-surface-bg text-sm text-ink-primary placeholder:text-ink-secondary"
                  />
                </div>
              )}

              {message && (
                <div
                  role="status"
                  className={`border px-3 py-2 text-xs ${
                    message.type === 'success'
                      ? 'border-status-success text-status-success bg-surface-bg'
                      : 'border-status-error text-status-error bg-surface-bg'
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
                {mode === 'signup'
                  ? 'Create account'
                  : mode === 'signin'
                  ? 'Sign in'
                  : 'Send reset link'}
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
                onClick={() => {
                  setMode('signin')
                  setMessage(null)
                }}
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
