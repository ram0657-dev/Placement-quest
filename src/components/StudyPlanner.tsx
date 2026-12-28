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
  'Not Ready': 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-50 dark:bg-rose-950/30',
  'Building Base': 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-50 dark:bg-amber-950/30',
  'On Track': 'text-blue-600 dark:text-blue-400 border-blue-500/30 bg-blue-50 dark:bg-blue-950/30',
  'Drive Ready': 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30',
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
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-blue-600" />
              Preparation Readiness Indicator
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Transparent 100-point rubric derived directly from your tracked accuracy, coverage, mocks, coding & consistency.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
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
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-zinc-900 dark:text-zinc-100">
                <span>{p.label}</span>
                <span className="font-mono text-blue-600 dark:text-blue-400 tabular-nums">
                  {p.score}/{p.weight}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${p.pct}%` }}
                />
              </div>
              <div className="text-[10px] text-zinc-500">{p.detail}</div>
              <div className="text-[9px] font-mono text-zinc-400 flex items-start gap-1 pt-0.5">
                <Info className="w-3 h-3 shrink-0 mt-0.5" />
                <span>{p.formula}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Personalized Study Planner */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-indigo-500" />
              Personalized Study Planner
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {plan.daysRemaining} day{plan.daysRemaining === 1 ? '' : 's'} remaining · prioritized weakest-first ({plan.weakOrder.slice(0, 3).join(', ')}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
              <span>Drive Date</span>
              <input
                type="date"
                value={targetDriveDate}
                onChange={(e) => onChangeDriveDate(e.target.value)}
                className="h-8 px-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
              />
            </label>
            <label className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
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
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/30 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Day {day.dayOffset + 1} · {day.dateLabel}
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                  {day.phase} · {day.totalMinutes}m
                </span>
              </div>

              <div className="space-y-1.5">
                {day.tasks.map((t) => {
                  const done = completedPlanTaskIds.includes(t.id)
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 text-[11px] rounded-md border border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#111113] px-2.5 py-1.5"
                    >
                      <button
                        onClick={() => onTogglePlanTask(t.id)}
                        className={`flex items-center gap-2 text-left min-w-0 flex-1 ${
                          done ? 'line-through text-zinc-400' : 'text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            done ? 'text-emerald-500' : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] text-zinc-400">{t.minutes}m</span>
                        <button
                          onClick={() => onNavigate(t.targetView, t.focusCategory)}
                          className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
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
