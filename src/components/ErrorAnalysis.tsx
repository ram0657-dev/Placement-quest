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
  Unassessed: 'text-zinc-500 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40',
  'Needs Work': 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-50 dark:bg-rose-950/30',
  Developing: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-50 dark:bg-amber-950/30',
  Proficient: 'text-blue-600 dark:text-blue-400 border-blue-500/30 bg-blue-50 dark:bg-blue-950/30',
  Mastered: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30',
}

const ERROR_META: Record<ErrorType, { label: string; color: string; tip: string }> = {
  rushed: {
    label: 'Rushed (<10s)',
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
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            Error Track Analysis
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Deep diagnostic view across error patterns, solve speed, phase accuracy & weak topics feeding your next AI set.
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

      {/* High-level KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Accuracy Rate</div>
          <div className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
            stats.accuracy >= 70 ? 'text-emerald-600 dark:text-emerald-400' : stats.accuracy >= 45 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {stats.accuracy}%
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">{stats.rightCount} correct · {stats.wrongCount} missed</div>
        </div>
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 inline-flex items-center gap-1">
            <Gauge className="w-3 h-3" /> Speed Split
          </div>
          <div className="text-sm font-semibold font-mono tabular-nums mt-1 text-zinc-900 dark:text-zinc-100">
            <span className="text-rose-500">{stats.avgWrongSec}s</span> wrong · <span className="text-emerald-500">{stats.avgRightSec}s</span> right
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            {stats.wrongCount === 0
              ? 'No wrong attempts yet'
              : stats.avgWrongSec < 12
              ? 'Slow down — misses are rushed'
              : stats.avgWrongSec > stats.avgRightSec + 15
              ? 'Spending extra time on tough Qs'
              : 'Balanced pacing across attempts'}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 inline-flex items-center gap-1">
            <TrendingDown className="w-3 h-3" /> Primary Leak
          </div>
          <div className="text-sm font-semibold mt-1 text-zinc-900 dark:text-zinc-100">
            {stats.topError ? ERROR_META[stats.topError.type].label : 'None yet'}
          </div>
          <div className="text-[10px] text-zinc-500 mt-1">
            {stats.topError
              ? `${stats.topError.count} of ${stats.wrongCount} errors (${Math.round((stats.topError.count / Math.max(1, stats.wrongCount)) * 100)}%)`
              : 'Keep practicing cleanly'}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 inline-flex items-center gap-1">
            <BarChart3 className="w-3 h-3" /> Logged Sample
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums mt-0.5 text-zinc-900 dark:text-zinc-100">
            {stats.total}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Recent attempts tracked</div>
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
              className={`text-left rounded-lg border p-3 transition ${
                filterErr === key
                  ? meta.color
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                <span>{meta.label}</span>
                <span className="tabular-nums">{share}%</span>
              </div>
              <div className="text-lg font-semibold font-mono tabular-nums mt-0.5">{count}</div>
              <div className="text-[10px] text-zinc-500 mt-1 line-clamp-2">{meta.tip}</div>
            </button>
          )
        })}
      </div>

      {/* Phase & Category Error Breakdown */}
      {stats.total > 0 && (
        <div className="grid md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/30 p-3.5 space-y-2.5">
            <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
              Error Rate by Phase
            </div>
            <div className="space-y-2">
              {([1, 2, 3, 4] as DifficultyLevel[]).map((lvl) => {
                const p = stats.byPhase[lvl]
                const errPct = p.total > 0 ? Math.round((p.wrong / p.total) * 100) : 0
                return (
                  <div key={lvl} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-zinc-700 dark:text-zinc-300">{PHASE_LABELS[lvl]}</span>
                      <span className={p.total === 0 ? 'text-zinc-400' : errPct > 30 ? 'text-rose-500' : 'text-emerald-500'}>
                        {p.total === 0 ? 'No attempts' : `${p.wrong}/${p.total} err (${errPct}%)`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${errPct > 30 ? 'bg-rose-500' : errPct > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${p.total === 0 ? 0 : errPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-zinc-950/30 p-3.5 space-y-2.5">
            <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
              Error Rate by Category
            </div>
            <div className="space-y-2">
              {stats.catBreakdown.map((row) => (
                <div key={row.cat} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-zinc-700 dark:text-zinc-300">{row.label}</span>
                    <span className={row.errRate > 40 ? 'text-rose-500' : row.errRate > 0 ? 'text-amber-500' : 'text-emerald-500'}>
                      {row.wrong}/{row.total} err ({row.errRate}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.errRate > 40 ? 'bg-rose-500' : row.errRate > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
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
                <span className="font-mono text-[10px] text-rose-500">{t.wrong}/{t.total} ({t.errRate}%)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Adaptive Learning Plan */}
      {adaptiveSummary && (
        <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
          {/* Insufficient evidence notice */}
          {adaptiveSummary.insufficientEvidenceCount > 0 && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 px-3 py-2 text-[11px] text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {adaptiveSummary.insufficientEvidenceCount} wrong attempt{adaptiveSummary.insufficientEvidenceCount === 1 ? '' : 's'}
              </span>{' '}
              left unclassified — insufficient timing or repeat-mistake evidence yet to assign a reliable root cause.
            </div>
          )}

          {/* Difficulty Recommendation & Daily Plan */}
          <div className="grid md:grid-cols-2 gap-3.5">
            <div className="rounded-lg border border-blue-500/25 bg-blue-50/40 dark:bg-blue-950/20 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-blue-500" />
                  Recommended Difficulty
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-blue-500/30 text-blue-700 dark:text-blue-300 bg-white/70 dark:bg-zinc-950/70 capitalize">
                  {adaptiveSummary.recommendation.confidence} confidence
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {PHASE_LABELS[adaptiveSummary.recommendation.recommended]}
                </span>
                {adaptiveSummary.recommendation.sampleSize > 0 && (
                  <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                    {adaptiveSummary.recommendation.recentAccuracy}% acc · {adaptiveSummary.recommendation.avgSec}s avg (n={adaptiveSummary.recommendation.sampleSize})
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {adaptiveSummary.recommendation.reason}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  Personalized Daily Distribution
                </span>
                <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                  {adaptiveSummary.dailyDistribution.reduce((s, d) => s + d.count, 0)} Qs/day
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {adaptiveSummary.dailyDistribution.map((slot) => (
                  <button
                    key={slot.category}
                    onClick={() => onPracticeWeak(slot.category)}
                    className="text-left rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1.5 hover:border-blue-500/40 transition"
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium text-zinc-800 dark:text-zinc-200">
                      <span>{CAT_LABELS[slot.category] || slot.category}</span>
                      <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400 tabular-nums">
                        {slot.count} ({slot.sharePct}%)
                      </span>
                    </div>
                    <div className="text-[9px] text-zinc-500 truncate mt-0.5">{slot.focusReason}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Topic-Wise Mastery Scores */}
          {adaptiveSummary.topicMastery.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Topic-Wise Mastery Scores
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {adaptiveSummary.topicMastery.slice(0, 9).map((tm) => (
                  <button
                    key={tm.tag}
                    onClick={() => onPracticeWeak(tm.category)}
                    className="text-left rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40 p-2.5 space-y-1.5 hover:border-blue-500/40 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-900 dark:text-zinc-100 line-clamp-1">
                        {tm.tag}
                      </span>
                      <span className={`shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-mono ${MASTERY_STYLES[tm.level]}`}>
                        {tm.level}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          tm.masteryScore >= 85
                            ? 'bg-emerald-500'
                            : tm.masteryScore >= 70
                            ? 'bg-blue-500'
                            : tm.masteryScore >= 45
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${tm.masteryScore}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 tabular-nums">
                      <span>{tm.masteryScore}/100 · {tm.accuracy}% ({tm.correct}/{tm.attempts})</span>
                      <span>{tm.avgSec}s</span>
                    </div>
                    {tm.recurringMistake && (
                      <div className="text-[9px] font-mono text-rose-600 dark:text-rose-400">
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
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
                  Spaced Repetition Queue ({adaptiveSummary.dueReviewCount} due now)
                </div>
                <span className="text-[10px] font-mono text-zinc-500">1d → 3d → 7d → 14d → 30d</span>
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {adaptiveSummary.reviewQueue.slice(0, 6).map((item) => (
                  <div
                    key={item.questionId}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">{item.tag}</span>
                        <span className="text-zinc-400">· P{item.difficulty}</span>
                        <span className="text-zinc-400">· {item.wrongCount} miss{item.wrongCount === 1 ? '' : 'es'}</span>
                      </div>
                      <p className="text-[11px] text-zinc-800 dark:text-zinc-200 truncate mt-0.5">{item.prompt}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded border text-[10px] font-mono ${
                        item.isDue
                          ? 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-50 dark:bg-rose-950/30'
                          : 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30'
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
          <div role="status" aria-live="polite" aria-label="Loading attempt history" className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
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
          <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 py-8 px-4 text-center space-y-2.5">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {stats.total === 0
                ? 'No practice history yet. Complete a few questions in the Practice Arena to unlock Error Track Analysis, mastery scores, and spaced repetition.'
                : 'No errors match this filter — clean streak!'}
            </p>
            {stats.total === 0 && (
              <button
                type="button"
                onClick={() => onPracticeWeak('mixed')}
                className="min-h-[38px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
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
                  ? 'text-amber-600 dark:text-amber-400'
                  : secs > targetSec
                  ? 'text-rose-500'
                  : 'text-zinc-400'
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
                      {errMeta && (
                        <span className={`px-1.5 py-0.5 rounded border ${errMeta.color}`}>{errMeta.label}</span>
                      )}
                    </div>
                    <span className={`tabular-nums ${paceCls}`}>
                      {secs}s / {targetSec}s target · {a.day_key}
                    </span>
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

                  <div className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800/60 space-y-1">
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">Why: </span>
                      {a.explanation}
                    </div>
                    {errMeta && (
                      <div className="text-[10px] text-zinc-500">
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300">Actionable Fix: </span>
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
