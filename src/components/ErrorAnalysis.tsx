import React, { useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, Clock, Compass, Gauge, Layers, RefreshCw, Target, TrendingDown, Zap } from 'lucide-react'
import type { AdaptiveLearningSummary, MasteryLevel } from '../lib/learningEngine'
import type { DifficultyLevel, ErrorType, QuestionAttempt } from '../types'

interface ErrorAnalysisProps {
 attempts: QuestionAttempt[]
 adaptiveSummary?: AdaptiveLearningSummary
 onPracticeWeak: (cat: string) => void
 loading?: boolean
}

const PHASE_LABELS: Record<DifficultyLevel, string> = {
 1: 'P1 · Foundation',
 2: 'P2 · Standard',
 3: 'P3 · Hard',
 4: 'P4 · Elite',
}

const PHASE_TARGET_SEC: Record<DifficultyLevel, number> = {
 1: 45,
 2: 60,
 3: 75,
 4: 90,
}

const CAT_LABELS: Record<string, string> = {
 quant: 'Quant',
 reasoning: 'Reasoning',
 grammar: 'Grammar',
 vocab: 'Vocab',
 corporate: 'Corporate',
 core: 'Core CS',
}

const MASTERY_STYLES: Record<MasteryLevel, string> = {
 Unassessed: 'text-ink-secondary border-line bg-surface-elevated ',
  'Needs Work': 'text-status-error dark:text-status-error border-status-error/50 bg-status-error/15 ',
 Developing: 'text-status-warning dark:text-status-warning border-status-warning/50 bg-status-warning/15 ',
 Proficient: 'text-brand border-brand/50 bg-brand-muted ',
 Mastered: 'text-status-success dark:text-status-success border-status-success/50 bg-status-success/15 ',
}

const ERROR_META: Record<ErrorType, { label: string; color: string; tip: string }> = {
 rushed: {
 label: 'Rushed (<10s)',
 color: 'text-status-warning dark:text-status-warning bg-status-warning/15  border-status-warning/50',
 tip: 'Slow down on the first read — spot constraints before picking.',
  },
 time_pressure: {
 label: 'Time Pressure',
 color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 border-orange-500/30',
 tip: 'Practice faster elimination & mental shortcuts to beat the clock.',
  },
 concept_gap: {
 label: 'Concept Gap',
 color: 'text-status-error dark:text-status-error bg-status-error/15  border-status-error/50',
 tip: 'Review the step-by-step derivation and drill this topic again.',
  },
 careless: {
 label: 'Trap / Slip',
 color: 'text-brand dark:text-brand bg-brand-muted  border-brand/50',
 tip: 'Watch for units, negation words ("NOT", "EXCEPT"), and distractors.',
  },
}

export const ErrorAnalysis: React.FC<ErrorAnalysisProps> = ({
 attempts,
 adaptiveSummary,
 onPracticeWeak,
 loading,
}) => {
 const [filterCat, setFilterCat] = useState<string>('all')
 const [filterErr, setFilterErr] = useState<string>('all')

 const stats = useMemo(() => {
 const total = attempts.length
 const wrong = attempts.filter((a) => !a.is_correct)
 const right = attempts.filter((a) => a.is_correct)
 const accuracy = total > 0 ? Math.round((right.length / total) * 100) : 0
 const avgSec = total > 0 ? Math.round(attempts.reduce((s, a) => s + a.time_taken_ms, 0) / total / 1000) : 0
 const avgWrongSec =
 wrong.length > 0 ? Math.round(wrong.reduce((s, a) => s + a.time_taken_ms, 0) / wrong.length / 1000) : 0
 const avgRightSec =
 right.length > 0 ? Math.round(right.reduce((s, a) => s + a.time_taken_ms, 0) / right.length / 1000) : 0

 const byError: Record<ErrorType, number> = {
 rushed: 0,
 time_pressure: 0,
 concept_gap: 0,
 careless: 0,
    }
 for (const w of wrong) {
 if (w.error_type && byError[w.error_type] !== undefined) byError[w.error_type]++
    }

 const topErrorEntry = (Object.entries(byError) as [ErrorType, number][])
      .filter(([, c]) => c > 0)
      .sort((a, b) => b[1] - a[1])[0]

 const byTag: Record<string, { total: number; wrong: number; category: string }> = {}
 const byCat: Record<string, { total: number; wrong: number }> = {}
 const byPhase: Record<DifficultyLevel, { total: number; wrong: number }> = {
 1: { total: 0, wrong: 0 },
 2: { total: 0, wrong: 0 },
 3: { total: 0, wrong: 0 },
 4: { total: 0, wrong: 0 },
    }

 for (const a of attempts) {
 const k = a.tag || a.category
 if (!byTag[k]) byTag[k] = { total: 0, wrong: 0, category: a.category }
 byTag[k].total++
 if (!a.is_correct) byTag[k].wrong++

 if (!byCat[a.category]) byCat[a.category] = { total: 0, wrong: 0 }
 byCat[a.category].total++
 if (!a.is_correct) byCat[a.category].wrong++

 const diff = ([1, 2, 3, 4].includes(a.difficulty) ? a.difficulty : 1) as DifficultyLevel
 byPhase[diff].total++
 if (!a.is_correct) byPhase[diff].wrong++
    }

 const weakTags = Object.entries(byTag)
      .filter(([, v]) => v.wrong > 0)
      .map(([tag, v]) => ({ tag, ...v, errRate: Math.round((v.wrong / v.total) * 100) }))
      .sort((a, b) => b.wrong - a.wrong || b.errRate - a.errRate)
      .slice(0, 8)

 const catBreakdown = Object.entries(byCat)
      .map(([cat, v]) => ({
 cat,
 label: CAT_LABELS[cat] || cat,
        ...v,
 errRate: v.total > 0 ? Math.round((v.wrong / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.errRate - a.errRate || b.wrong - a.wrong)

 return {
 total,
 wrongCount: wrong.length,
 rightCount: right.length,
 accuracy,
 avgSec,
 avgWrongSec,
 avgRightSec,
 byError,
 topError: topErrorEntry ? { type: topErrorEntry[0], count: topErrorEntry[1] } : null,
 weakTags,
 catBreakdown,
 byPhase,
 wrong,
    }
  }, [attempts])

 const filteredWrong = useMemo(() => {
 return stats.wrong.filter((w) => {
 if (filterCat !== 'all' && w.category !== filterCat) return false
 if (filterErr !== 'all' && w.error_type !== filterErr) return false
 return true
    })
  }, [filterCat, filterErr, stats.wrong])

 return (
    <div className="rounded-none border border-line bg-surface-secondary p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink-primary flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-status-error" />
 Error Track Analysis
          </h3>
          <p className="text-xs text-ink-secondary mt-0.5">
 Deep diagnostic view across error patterns, solve speed, phase accuracy & weak topics feeding your next AI set.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-ink-secondary">
          <span className="px-2 py-1 rounded-none border border-line bg-surface-elevated inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> {stats.avgSec}s avg
          </span>
          <span className="px-2 py-1 rounded-none border border-line bg-surface-elevated inline-flex items-center gap-1">
            <Target className="w-3 h-3" /> {stats.wrongCount}/{stats.total} missed
          </span>
        </div>
      </div>

      {/* High-level KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-none border border-line bg-surface-elevated p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary">Accuracy Rate</div>
          <div className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
 stats.accuracy >= 70 ? 'text-status-success dark:text-status-success' : stats.accuracy >= 45 ? 'text-status-warning dark:text-status-warning' : 'text-status-error dark:text-status-error'
          }`}>
            {stats.accuracy}%
          </div>
          <div className="text-[10px] text-ink-secondary mt-0.5">{stats.rightCount} correct · {stats.wrongCount} missed</div>
        </div>
        <div className="rounded-none border border-line bg-surface-elevated p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary inline-flex items-center gap-1">
            <Gauge className="w-3 h-3" /> Speed Split
          </div>
          <div className="text-sm font-semibold font-mono tabular-nums mt-1 text-ink-primary">
            <span className="text-status-error">{stats.avgWrongSec}s</span> wrong · <span className="text-status-success">{stats.avgRightSec}s</span> right
          </div>
          <div className="text-[10px] text-ink-secondary mt-1">
            {stats.wrongCount === 0
              ? 'No wrong attempts yet'
              : stats.avgWrongSec < 12
              ? 'Slow down — misses are rushed'
              : stats.avgWrongSec > stats.avgRightSec + 15
              ? 'Spending extra time on tough Qs'
              : 'Balanced pacing across attempts'}
          </div>
        </div>
        <div className="rounded-none border border-line bg-surface-elevated p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary inline-flex items-center gap-1">
            <TrendingDown className="w-3 h-3" /> Primary Leak
          </div>
          <div className="text-sm font-semibold mt-1 text-ink-primary">
            {stats.topError ? ERROR_META[stats.topError.type].label : 'None yet'}
          </div>
          <div className="text-[10px] text-ink-secondary mt-1">
            {stats.topError
              ? `${stats.topError.count} of ${stats.wrongCount} errors (${Math.round((stats.topError.count / Math.max(1, stats.wrongCount)) * 100)}%)`
              : 'Keep practicing cleanly'}
          </div>
        </div>
        <div className="rounded-none border border-line bg-surface-elevated p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary inline-flex items-center gap-1">
            <BarChart3 className="w-3 h-3" /> Logged Sample
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums mt-0.5 text-ink-primary">
            {stats.total}
          </div>
          <div className="text-[10px] text-ink-secondary mt-0.5">Recent attempts tracked</div>
        </div>
      </div>

      {/* Diagnostic breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(Object.keys(ERROR_META) as ErrorType[]).map((key) => {
 const meta = ERROR_META[key]
 const count = stats.byError[key]
 const share = stats.wrongCount > 0 ? Math.round((count / stats.wrongCount) * 100) : 0
 return (
            <button
 key={key}
 onClick={() => setFilterErr((cur) => (cur === key ? 'all' : key))}
 className={`text-left rounded-none border p-3 transition ${
 filterErr === key
                  ? meta.color
                  : 'border-line bg-surface-elevated  hover:border-line dark:hover:border-line'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
                <span>{meta.label}</span>
                <span className="tabular-nums">{share}%</span>
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums mt-0.5">{count}</div>
              <div className="text-[10px] text-ink-secondary mt-1 line-clamp-2">{meta.tip}</div>
            </button>
          )
        })}
      </div>

      {/* Phase & Category Error Breakdown */}
      {stats.total > 0 && (
        <div className="grid md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-none border border-line dark:border-line bg-surface-elevated p-3.5 space-y-2.5">
            <div className="text-[11px] font-semibold text-ink-primary">
 Error Rate by Phase
            </div>
            <div className="space-y-2">
              {([1, 2, 3, 4] as DifficultyLevel[]).map((lvl) => {
 const p = stats.byPhase[lvl]
 const errPct = p.total > 0 ? Math.round((p.wrong / p.total) * 100) : 0
 return (
                  <div key={lvl} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-ink-primary">{PHASE_LABELS[lvl]}</span>
                      <span className={p.total === 0 ? 'text-ink-secondary' : errPct > 30 ? 'text-status-error' : 'text-status-success'}>
                        {p.total === 0 ? 'No attempts' : `${p.wrong}/${p.total} err (${errPct}%)`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                      <div
 className={`h-full rounded-full ${errPct > 30 ? 'bg-status-error/15' : errPct > 0 ? 'bg-status-warning/15' : 'bg-status-success/15'}`}
 style={{ width: `${p.total === 0 ? 0 : errPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-none border border-line dark:border-line bg-surface-elevated p-3.5 space-y-2.5">
            <div className="text-[11px] font-semibold text-ink-primary">
 Error Rate by Category
            </div>
            <div className="space-y-2">
              {stats.catBreakdown.map((row) => (
                <div key={row.cat} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-ink-primary">{row.label}</span>
                    <span className={row.errRate > 40 ? 'text-status-error' : row.errRate > 0 ? 'text-status-warning' : 'text-status-success'}>
                      {row.wrong}/{row.total} err ({row.errRate}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div
 className={`h-full rounded-full ${row.errRate > 40 ? 'bg-status-error/15' : row.errRate > 0 ? 'bg-status-warning/15' : 'bg-status-success/15'}`}
 style={{ width: `${row.errRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Weakest Topics */}
      {stats.weakTags.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-ink-primary flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-status-warning" /> Top Weak Topics (AI Priority Queue)
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.weakTags.map((t) => (
              <button
 key={t.tag}
 onClick={() => onPracticeWeak(t.category)}
 className="px-2.5 py-1.5 rounded-none border border-line hover:border-brand/50 bg-surface-elevated text-xs flex items-center gap-2 transition"
              >
                <span className="font-medium text-ink-primary">{t.tag}</span>
                <span className="font-mono text-[10px] text-status-error">{t.wrong}/{t.total} ({t.errRate}%)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Adaptive Learning Plan */}
      {adaptiveSummary && (
        <div className="space-y-4 pt-2 border-t border-line">
          {/* Insufficient evidence notice */}
          {adaptiveSummary.insufficientEvidenceCount > 0 && (
            <div className="rounded-none border border-line bg-surface-elevated px-3 py-2 text-[11px] text-ink-secondary">
              <span className="font-semibold text-ink-primary">
                {adaptiveSummary.insufficientEvidenceCount} wrong attempt{adaptiveSummary.insufficientEvidenceCount === 1 ? '' : 's'}
              </span>{' '}
 left unclassified — insufficient timing or repeat-mistake evidence yet to assign a reliable root cause.
            </div>
          )}

          {/* Difficulty Recommendation & Daily Plan */}
          <div className="grid md:grid-cols-2 gap-3.5">
            <div className="rounded-none border border-brand/50 bg-brand-muted p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ink-primary inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-brand" />
 Recommended Difficulty
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-brand/50 text-brand dark:text-brand bg-white/70 capitalize">
                  {adaptiveSummary.recommendation.confidence} confidence
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-semibold text-ink-primary">
                  {PHASE_LABELS[adaptiveSummary.recommendation.recommended]}
                </span>
                {adaptiveSummary.recommendation.sampleSize > 0 && (
                  <span className="text-[10px] font-mono text-ink-secondary tabular-nums">
                    {adaptiveSummary.recommendation.recentAccuracy}% acc · {adaptiveSummary.recommendation.avgSec}s avg (n={adaptiveSummary.recommendation.sampleSize})
                  </span>
                )}
              </div>
              <p className="text-[11px] text-ink-secondary leading-relaxed">
                {adaptiveSummary.recommendation.reason}
              </p>
            </div>

            <div className="rounded-none border border-line bg-surface-elevated p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ink-primary inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-brand" />
 Personalized Daily Distribution
                </span>
                <span className="text-[10px] font-mono text-ink-secondary tabular-nums">
                  {adaptiveSummary.dailyDistribution.reduce((s, d) => s + d.count, 0)} Qs/day
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {adaptiveSummary.dailyDistribution.map((slot) => (
                  <button
 key={slot.category}
 onClick={() => onPracticeWeak(slot.category)}
 className="text-left rounded-none border border-line bg-white px-2 py-1.5 hover:border-brand/50 transition"
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium text-ink-primary">
                      <span>{CAT_LABELS[slot.category] || slot.category}</span>
                      <span className="font-mono text-[10px] text-brand tabular-nums">
                        {slot.count} ({slot.sharePct}%)
                      </span>
                    </div>
                    <div className="text-[9px] text-ink-secondary truncate mt-0.5">{slot.focusReason}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Topic-Wise Mastery Scores */}
          {adaptiveSummary.topicMastery.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink-primary">
 Topic-Wise Mastery Scores
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {adaptiveSummary.topicMastery.slice(0, 9).map((tm) => (
                  <button
 key={tm.tag}
 onClick={() => onPracticeWeak(tm.category)}
 className="text-left rounded-none border border-line bg-surface-elevated p-2.5 space-y-1.5 hover:border-brand/50 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-ink-primary line-clamp-1">
                        {tm.tag}
                      </span>
                      <span className={`shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-mono ${MASTERY_STYLES[tm.level]}`}>
                        {tm.level}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                      <div
 className={`h-full rounded-full ${
 tm.masteryScore >= 85
                            ? 'bg-status-success/15'
                            : tm.masteryScore >= 70
                            ? 'bg-brand'
                            : tm.masteryScore >= 45
                            ? 'bg-status-warning/15'
                            : 'bg-status-error/15'
                        }`}
 style={{ width: `${tm.masteryScore}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-ink-secondary tabular-nums">
                      <span>{tm.masteryScore}/100 · {tm.accuracy}% ({tm.correct}/{tm.attempts})</span>
                      <span>{tm.avgSec}s</span>
                    </div>
                    {tm.recurringMistake && (
                      <div className="text-[9px] font-mono text-status-error dark:text-status-error">
 Recurring: {tm.recurringMistake}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Spaced Repetition Review Queue */}
          {adaptiveSummary.reviewQueue.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink-primary inline-flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-status-success" />
 Spaced Repetition Queue ({adaptiveSummary.dueReviewCount} due now)
                </div>
                <span className="text-[10px] font-mono text-ink-secondary">1d → 3d → 7d → 14d → 30d</span>
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {adaptiveSummary.reviewQueue.slice(0, 6).map((item) => (
                  <div
 key={item.questionId}
 className="rounded-none border border-line bg-surface-elevated px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono">
                        <span className="text-brand font-semibold">{item.tag}</span>
                        <span className="text-ink-secondary">· P{item.difficulty}</span>
                        <span className="text-ink-secondary">· {item.wrongCount} miss{item.wrongCount === 1 ? '' : 'es'}</span>
                      </div>
                      <p className="text-[11px] text-ink-primary truncate mt-0.5">{item.prompt}</p>
                    </div>
                    <span
 className={`shrink-0 px-2 py-0.5 rounded border text-[10px] font-mono ${
 item.isDue
                          ? 'text-status-error dark:text-status-error border-status-error/50 bg-status-error/15 '
                          : 'text-status-success dark:text-status-success border-status-success/50 bg-status-success/15 '
                      }`}
                    >
                      {item.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Wrong-answer review log */}
      <div className="space-y-3 pt-2 border-t border-line">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-ink-primary">
 Detailed Explanations ({filteredWrong.length})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['all', 'quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core'].map((c) => (
              <button
 key={c}
 onClick={() => setFilterCat(c)}
 className={`h-6 px-2 rounded text-[10px] font-medium capitalize border transition ${
 filterCat === c
                    ? 'bg-surface-elevated dark:bg-surface-elevated text-white dark:text-ink-primary border-line dark:border-line'
                    : 'border-line text-ink-secondary hover:text-ink-primary dark:hover:text-ink-primary'
                }`}
              >
                {c === 'core' ? 'Core CS' : c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div role="status" aria-live="polite" aria-label="Loading attempt history" className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-none border border-line p-4 space-y-2.5">
                <div className="flex justify-between gap-4">
                  <div className="skeleton h-3.5 w-32" />
                  <div className="skeleton h-3.5 w-24" />
                </div>
                <div className="skeleton h-4 w-full" />
                <div className="grid sm:grid-cols-2 gap-2">
                  <div className="skeleton h-8 w-full" />
                  <div className="skeleton h-8 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredWrong.length === 0 ? (
          <div className="rounded-none border border-dashed border-line py-8 px-4 text-center space-y-2.5">
            <p className="text-xs text-ink-secondary">
              {stats.total === 0
                ? 'No practice history yet. Complete a few questions in the Practice Arena to unlock Error Track Analysis, mastery scores, and spaced repetition.'
                : 'No errors match this filter — clean streak!'}
            </p>
            {stats.total === 0 && (
              <button
 type="button"
 onClick={() => onPracticeWeak('mixed')}
 className="min-h-[38px] px-4 rounded-none bg-brand hover:opacity-90 text-brand-contrast text-xs font-medium transition"
              >
 Start First Practice Set →
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredWrong.slice(0, 30).map((a) => {
 const errMeta = a.error_type ? ERROR_META[a.error_type] : null
 const secs = Math.max(1, Math.round(a.time_taken_ms / 1000))
 const targetSec = PHASE_TARGET_SEC[a.difficulty] || 60
 const paceCls =
 secs < 12
                  ? 'text-status-warning dark:text-status-warning'
                  : secs > targetSec
                  ? 'text-status-error'
                  : 'text-ink-secondary'
 return (
                <div
 key={a.id}
 className="rounded-none border border-line bg-surface-elevated p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-brand font-semibold">{a.tag}</span>
                      <span className="px-1.5 py-0.5 rounded border border-line text-ink-secondary">
                        {PHASE_LABELS[a.difficulty] || `P${a.difficulty}`}
                      </span>
                      {errMeta && (
                        <span className={`px-1.5 py-0.5 rounded border ${errMeta.color}`}>{errMeta.label}</span>
                      )}
                    </div>
                    <span className={`tabular-nums ${paceCls}`}>
                      {secs}s / {targetSec}s target · {a.day_key}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-ink-primary leading-relaxed">{a.prompt}</p>

                  <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-none border border-status-error/50 bg-status-error/15 px-2.5 py-1.5 text-status-error dark:text-status-error">
                      <span className="font-semibold">Your answer: </span>
                      {a.options?.[a.selected_index] ?? '—'}
                    </div>
                    <div className="rounded-none border border-status-success/50 bg-status-success/15 px-2.5 py-1.5 text-status-success dark:text-status-success">
                      <span className="font-semibold">Correct: </span>
                      {a.options?.[a.answer_index] ?? '—'}
                    </div>
                  </div>

                  <div className="text-[11px] text-ink-secondary leading-relaxed pt-1.5 border-t border-line dark:border-line space-y-1">
                    <div>
                      <span className="font-semibold text-ink-primary">Why: </span>
                      {a.explanation}
                    </div>
                    {errMeta && (
                      <div className="text-[10px] text-ink-secondary">
                        <span className="font-semibold text-ink-primary">Actionable Fix: </span>
                        {errMeta.tip}
                      </div>
                    )}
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
