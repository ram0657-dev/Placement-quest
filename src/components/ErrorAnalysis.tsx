import React, { useMemo, useState } from 'react'
import { AlertTriangle, Clock, Sparkles, Target, Zap } from 'lucide-react'
import type { DifficultyLevel, ErrorType, QuestionAttempt } from '../types'

interface ErrorAnalysisProps {
  attempts: QuestionAttempt[]
  onPracticeWeak: (cat: string) => void
  loading?: boolean
}

const PHASE_LABELS: Record<DifficultyLevel, string> = {
  1: 'P1 · Foundation',
  2: 'P2 · Standard',
  3: 'P3 · Hard',
  4: 'P4 · Elite',
}

const ERROR_META: Record<ErrorType, { label: string; color: string; tip: string }> = {
  rushed: {
    label: 'Rushed (<12s)',
    color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-500/30',
    tip: 'Slow down on the first read — spot constraints before picking.',
  },
  time_pressure: {
    label: 'Time Pressure',
    color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 border-orange-500/30',
    tip: 'Practice faster elimination & mental shortcuts to beat the clock.',
  },
  concept_gap: {
    label: 'Concept Gap',
    color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border-rose-500/30',
    tip: 'Review the step-by-step derivation and drill this topic again.',
  },
  careless: {
    label: 'Trap / Slip',
    color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30 border-purple-500/30',
    tip: 'Watch for units, negation words ("NOT", "EXCEPT"), and distractors.',
  },
}

export const ErrorAnalysis: React.FC<ErrorAnalysisProps> = ({ attempts, onPracticeWeak, loading }) => {
  const [filterCat, setFilterCat] = useState<string>('all')
  const [filterErr, setFilterErr] = useState<string>('all')

  const stats = useMemo(() => {
    const total = attempts.length
    const wrong = attempts.filter((a) => !a.is_correct)
    const avgSec = total > 0 ? Math.round(attempts.reduce((s, a) => s + a.time_taken_ms, 0) / total / 1000) : 0

    const byError: Record<ErrorType, number> = {
      rushed: 0,
      time_pressure: 0,
      concept_gap: 0,
      careless: 0,
    }
    for (const w of wrong) {
      if (w.error_type && byError[w.error_type] !== undefined) byError[w.error_type]++
    }

    const byTag: Record<string, { total: number; wrong: number; category: string }> = {}
    for (const a of attempts) {
      const k = a.tag || a.category
      if (!byTag[k]) byTag[k] = { total: 0, wrong: 0, category: a.category }
      byTag[k].total++
      if (!a.is_correct) byTag[k].wrong++
    }

    const weakTags = Object.entries(byTag)
      .filter(([, v]) => v.wrong > 0)
      .map(([tag, v]) => ({ tag, ...v, errRate: Math.round((v.wrong / v.total) * 100) }))
      .sort((a, b) => b.wrong - a.wrong || b.errRate - a.errRate)
      .slice(0, 6)

    return { total, wrongCount: wrong.length, avgSec, byError, weakTags, wrong }
  }, [attempts])

  const filteredWrong = useMemo(() => {
    return stats.wrong.filter((w) => {
      if (filterCat !== 'all' && w.category !== filterCat) return false
      if (filterErr !== 'all' && w.error_type !== filterErr) return false
      return true
    })
  }, [filterCat, filterErr, stats.wrong])

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            Error Track Analysis
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Stored in your dedicated attempts database · Weak topics automatically feed your next AI question set.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500">
          <span className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {stats.avgSec}s avg
          </span>
          <span className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 inline-flex items-center gap-1">
            <Target className="w-3 h-3" /> {stats.wrongCount}/{stats.total} missed
          </span>
        </div>
      </div>

      {/* Diagnostic breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(Object.keys(ERROR_META) as ErrorType[]).map((key) => {
          const meta = ERROR_META[key]
          const count = stats.byError[key]
          return (
            <button
              key={key}
              onClick={() => setFilterErr((cur) => (cur === key ? 'all' : key))}
              className={`text-left rounded-lg border p-3 transition ${
                filterErr === key
                  ? meta.color
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{meta.label}</div>
              <div className="text-lg font-semibold font-mono tabular-nums mt-0.5">{count}</div>
              <div className="text-[10px] text-zinc-500 mt-1 line-clamp-2">{meta.tip}</div>
            </button>
          )
        })}
      </div>

      {/* Weakest Topics */}
      {stats.weakTags.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" /> Top Weak Topics (AI Priority Queue)
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.weakTags.map((t) => (
              <button
                key={t.tag}
                onClick={() => onPracticeWeak(t.category)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/50 bg-zinc-50 dark:bg-zinc-950 text-xs flex items-center gap-2 transition"
              >
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{t.tag}</span>
                <span className="font-mono text-[10px] text-rose-500">{t.errRate}% err</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Wrong-answer review log */}
      <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Detailed Explanations ({filteredWrong.length})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['all', 'quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core'].map((c) => (
              <button
                key={c}
                onClick={() => setFilterCat(c)}
                className={`h-6 px-2 rounded text-[10px] font-medium capitalize border transition ${
                  filterCat === c
                    ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {c === 'core' ? 'Core CS' : c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-zinc-400 font-mono">Loading attempt history…</div>
        ) : filteredWrong.length === 0 ? (
          <div className="py-8 text-center text-xs text-zinc-500">
            {stats.total === 0
              ? 'Attempt questions in the Practice Arena to build your Error Track Analysis.'
              : 'No errors match this filter — clean streak!'}
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredWrong.slice(0, 25).map((a) => {
              const errMeta = a.error_type ? ERROR_META[a.error_type] : null
              const secs = Math.max(1, Math.round(a.time_taken_ms / 1000))
              return (
                <div
                  key={a.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">{a.tag}</span>
                      <span className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                        {PHASE_LABELS[a.difficulty] || `P${a.difficulty}`}
                      </span>
                      {a.source === 'ai' && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 inline-flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" /> AI
                        </span>
                      )}
                      {errMeta && (
                        <span className={`px-1.5 py-0.5 rounded border ${errMeta.color}`}>{errMeta.label}</span>
                      )}
                    </div>
                    <span className="text-zinc-400 tabular-nums">{secs}s · {a.day_key}</span>
                  </div>

                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">{a.prompt}</p>

                  <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-md border border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/20 px-2.5 py-1.5 text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Your answer: </span>
                      {a.options?.[a.selected_index] ?? '—'}
                    </div>
                    <div className="rounded-md border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                      <span className="font-semibold">Correct: </span>
                      {a.options?.[a.answer_index] ?? '—'}
                    </div>
                  </div>

                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1 border-t border-zinc-200/60 dark:border-zinc-800/60">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Why: </span>
                    {a.explanation}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
