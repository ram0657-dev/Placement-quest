import React, { useMemo } from 'react'
import { CalendarDays, CheckCircle2, Clock, Gauge, Info, Target } from 'lucide-react'
import type { MockExamReport } from '../data/mockExamPatterns'
import { CODING_PROBLEMS } from '../data/codingProblems'
import { computeReadiness, generateStudyPlan } from '../lib/readinessAndPlanner'
import type { CategoryStat, QuestionCategory, ViewId } from '../types'

interface StudyPlannerProps {
 targetDriveDate: string
 onChangeDriveDate: (date: string) => void
 hoursPerDay: number
 onChangeHoursPerDay: (hours: number) => void
 totalAns: number
 totalCorrect: number
 catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, CategoryStat>
 mockReports: MockExamReport[]
 solvedCodingIds: string[]
 streak: number
 roadmapDoneCount: number
 roadmapTotalCount: number
 completedPlanTaskIds: string[]
 onTogglePlanTask: (id: string) => void
 onNavigate: (view: ViewId, category?: QuestionCategory) => void
}

const BAND_COLORS = {
  'Not Ready': 'text-status-error dark:text-status-error border-status-error/50 bg-status-error/15 ',
  'Building Base': 'text-status-warning dark:text-status-warning border-status-warning/50 bg-status-warning/15 ',
  'On Track': 'text-brand border-brand/50 bg-brand-muted ',
  'Drive Ready': 'text-status-success dark:text-status-success border-status-success/50 bg-status-success/15 ',
}

export const StudyPlanner: React.FC<StudyPlannerProps> = ({
 targetDriveDate,
 onChangeDriveDate,
 hoursPerDay,
 onChangeHoursPerDay,
 totalAns,
 totalCorrect,
 catStats,
 mockReports,
 solvedCodingIds,
 streak,
 roadmapDoneCount,
 roadmapTotalCount,
 completedPlanTaskIds,
 onTogglePlanTask,
 onNavigate,
}) => {
 const readiness = useMemo(
    () =>
 computeReadiness({
 totalAns,
 totalCorrect,
 catStats,
 mockReports,
 solvedCodingCount: solvedCodingIds.length,
 totalCodingProblems: CODING_PROBLEMS.length,
 streak,
 roadmapDoneCount,
 roadmapTotalCount,
      }),
 [
 catStats,
 mockReports,
 roadmapDoneCount,
 roadmapTotalCount,
 solvedCodingIds.length,
 streak,
 totalAns,
 totalCorrect,
    ]
  )

 const plan = useMemo(
    () =>
 generateStudyPlan({
 targetDriveDate,
 hoursPerDay,
 catStats,
      }),
 [catStats, hoursPerDay, targetDriveDate]
  )

 return (
    <div className="space-y-4">
      {/* Preparation Readiness Scorecard */}
      <div className="rounded-none border border-line bg-surface-secondary p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink-primary flex items-center gap-2">
              <Gauge className="w-4 h-4 text-brand" />
 Preparation Readiness Indicator
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
 Transparent 100-point rubric derived directly from your tracked accuracy, coverage, mocks, coding & consistency.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-ink-primary">
              {readiness.totalScore}/100
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${BAND_COLORS[readiness.band]}`}>
              {readiness.band}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {readiness.pillars.map((p) => (
            <div
 key={p.id}
 className="rounded-none border border-line bg-surface-elevated p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-ink-primary">
                <span>{p.label}</span>
                <span className="font-mono text-brand tabular-nums">
                  {p.score}/{p.weight}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                <div
 className="h-full rounded-full bg-brand transition-all"
 style={{ width: `${p.pct}%` }}
                />
              </div>
              <div className="text-[10px] text-ink-secondary">{p.detail}</div>
              <div className="text-[9px] font-mono text-ink-secondary flex items-start gap-1 pt-0.5">
                <Info className="w-3 h-3 shrink-0 mt-0.5" />
                <span>{p.formula}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Personalized Study Planner */}
      <div className="rounded-none border border-line bg-surface-secondary p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink-primary flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-brand" />
 Personalized Study Planner
            </h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              {plan.daysRemaining} day{plan.daysRemaining === 1 ? '' : 's'} remaining · prioritized weakest-first ({plan.weakOrder.slice(0, 3).join(', ')}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-ink-secondary">
              <span>Drive Date</span>
              <input
 type="date"
 value={targetDriveDate}
 onChange={(e) => onChangeDriveDate(e.target.value)}
 className="h-8 px-2 rounded-none border border-line bg-white text-xs text-ink-primary"
              />
            </label>
            <label className="flex items-center gap-2 text-ink-secondary">
              <Clock className="w-3.5 h-3.5" />
              <span>{hoursPerDay}h/day</span>
              <input
 type="range"
 min={1}
 max={6}
 step={0.5}
 value={hoursPerDay}
 onChange={(e) => onChangeHoursPerDay(Number(e.target.value))}
 className="accent-blue-600 w-24"
              />
            </label>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {plan.days.map((day) => (
            <div
 key={day.id}
 className="rounded-none border border-line bg-surface-elevated p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink-primary">
 Day {day.dayOffset + 1} · {day.dateLabel}
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono border border-line text-ink-secondary">
                  {day.phase} · {day.totalMinutes}m
                </span>
              </div>

              <div className="space-y-1.5">
                {day.tasks.map((t) => {
 const done = completedPlanTaskIds.includes(t.id)
 return (
                    <div
 key={t.id}
 className="flex items-center justify-between gap-2 text-[11px] rounded-none border border-line dark:border-line bg-surface-secondary px-2.5 py-1.5"
                    >
                      <button
 onClick={() => onTogglePlanTask(t.id)}
 className={`flex items-center gap-2 text-left min-w-0 flex-1 ${
 done ? 'line-through text-ink-secondary' : 'text-ink-primary '
                        }`}
                      >
                        <CheckCircle2
 className={`w-3.5 h-3.5 shrink-0 ${
 done ? 'text-status-success' : 'text-ink-secondary dark:text-ink-secondary'
                          }`}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] text-ink-secondary">{t.minutes}m</span>
                        <button
 onClick={() => onNavigate(t.targetView, t.focusCategory)}
 className="text-[10px] text-brand hover:underline inline-flex items-center gap-0.5"
                        >
                          <Target className="w-2.5 h-2.5" /> Open
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
