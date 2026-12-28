import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileCheck2,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import {
  MOCK_EXAM_PATTERNS,
  type MockExamPattern,
  type MockExamReport,
  type MockSectionResult,
} from '../data/mockExamPatterns'
import { COMPANY_DRILLS } from '../data/companyDrills'
import { QUESTION_BANK } from '../data/seed'
import type { DifficultyLevel, Question } from '../types'

interface MockExamArenaProps {
  reports: MockExamReport[]
  onSaveReport: (report: MockExamReport) => void
  onRecordAttempt?: (q: Question, selectedIdx: number, timeTakenMs: number) => void
  onOpenCoding?: () => void
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

function buildSectionQuestions(
  pattern: MockExamPattern,
  sectionIdx: number,
  targetCount: number
): Question[] {
  const sec = pattern.sections[sectionIdx]
  const companyPool = (COMPANY_DRILLS[pattern.slug] || []).filter((q) =>
    sec.categories.includes(q.category)
  )
  const bankPool = QUESTION_BANK.filter((q) => sec.categories.includes(q.category))

  const combined: Question[] = []
  const seen = new Set<string>()
  for (const q of [...companyPool, ...bankPool]) {
    if (seen.has(q.id)) continue
    seen.add(q.id)
    combined.push({
      ...q,
      difficulty: (q.difficulty || 2) as DifficultyLevel,
      source: 'bank',
    })
  }
  return combined.slice(0, Math.max(1, targetCount))
}

export const MockExamArena: React.FC<MockExamArenaProps> = ({
  reports,
  onSaveReport,
  onRecordAttempt,
  onOpenCoding,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<MockExamPattern['slug']>('tcs')
  const [negativeMarking, setNegativeMarking] = useState<boolean>(false)
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(1) // 0.5x quick, 1x standard
  const [strictLock, setStrictLock] = useState<boolean>(true)
  const [simulationMode, setSimulationMode] = useState<'verified_bank' | 'mixed_ai_simulation'>('verified_bank')

  // Active exam state
  const [running, setRunning] = useState(false)
  const [sectionIdx, setSectionIdx] = useState(0)
  const [qIdx, setQIdx] = useState(0)
  const [sectionQs, setSectionQs] = useState<Question[][]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [sectionTimeLeft, setSectionTimeLeft] = useState<number[]>([])
  const [sectionTimeLimit, setSectionTimeLimit] = useState<number[]>([])
  const [lockedSections, setLockedSections] = useState<boolean[]>([])
  const [latestReport, setLatestReport] = useState<MockExamReport | null>(null)
  const qStartRef = useRef<number>(Date.now())

  const pattern = useMemo(
    () => MOCK_EXAM_PATTERNS.find((p) => p.slug === selectedSlug) || MOCK_EXAM_PATTERNS[0],
    [selectedSlug]
  )

  useEffect(() => {
    setNegativeMarking(pattern.negativeMarkingDefault)
    setStrictLock(pattern.strictSectionLock)
  }, [pattern])

  const startMock = useCallback(() => {
    const built = pattern.sections.map((_, idx) => {
      const target = Math.max(2, Math.round(pattern.sections[idx].defaultQuestions * scaleMultiplier))
      return buildSectionQuestions(pattern, idx, target)
    })
    const limits = pattern.sections.map((s) =>
      Math.max(60, Math.round(s.defaultMinutes * 60 * scaleMultiplier))
    )
    setSectionQs(built)
    setSectionTimeLimit(limits)
    setSectionTimeLeft([...limits])
    setLockedSections(pattern.sections.map(() => false))
    setAnswers({})
    setSectionIdx(0)
    setQIdx(0)
    setLatestReport(null)
    setRunning(true)
    qStartRef.current = Date.now()
  }, [pattern, scaleMultiplier])

  const finishMock = useCallback(() => {
    if (!running) return
    setRunning(false)

    const secResults: MockSectionResult[] = pattern.sections.map((sec, sIdx) => {
      const qs = sectionQs[sIdx] || []
      let answered = 0
      let correct = 0
      let wrong = 0
      for (const q of qs) {
        if (answers[q.id] !== undefined) {
          answered++
          if (answers[q.id] === q.answer_index) correct++
          else wrong++
        }
      }
      const maxScore = qs.length
      const score = Math.max(0, Number((correct - (negativeMarking ? wrong * 0.25 : 0)).toFixed(2)))
      const limit = sectionTimeLimit[sIdx] || sec.defaultMinutes * 60
      const remaining = sectionTimeLeft[sIdx] ?? 0
      return {
        sectionId: sec.id,
        name: sec.name,
        total: qs.length,
        answered,
        correct,
        wrong,
        score,
        maxScore,
        accuracy: qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0,
        timeUsedSec: Math.max(0, limit - remaining),
        timeLimitSec: limit,
      }
    })

    const totalQuestions = secResults.reduce((s, r) => s + r.total, 0)
    const answered = secResults.reduce((s, r) => s + r.answered, 0)
    const correct = secResults.reduce((s, r) => s + r.correct, 0)
    const wrong = secResults.reduce((s, r) => s + r.wrong, 0)
    const rawScore = Number(secResults.reduce((s, r) => s + r.score, 0).toFixed(2))
    const maxScore = secResults.reduce((s, r) => s + r.maxScore, 0)
    const totalTimeSec = secResults.reduce((s, r) => s + r.timeUsedSec, 0)

    const report: MockExamReport = {
      id: `mock-${pattern.slug}-${Date.now()}`,
      companySlug: pattern.slug,
      companyName: pattern.companyName,
      examName: pattern.examName,
      simulationMode,
      negativeMarking,
      completedAt: new Date().toISOString(),
      totalQuestions,
      answered,
      correct,
      wrong,
      rawScore,
      maxScore,
      accuracy: totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0,
      totalTimeSec,
      sections: secResults,
    }
    setLatestReport(report)
    onSaveReport(report)
  }, [
    answers,
    negativeMarking,
    onSaveReport,
    pattern,
    running,
    sectionQs,
    sectionTimeLeft,
    sectionTimeLimit,
    simulationMode,
  ])

  // Active sectional countdown timer
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      setSectionTimeLeft((prev) => {
        const next = [...prev]
        const cur = (next[sectionIdx] ?? 0) - 1
        next[sectionIdx] = Math.max(0, cur)
        return next
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [running, sectionIdx])

  // Auto-advance section or submit exam when current section timer hits 0
  useEffect(() => {
    if (!running) return
    if (sectionTimeLeft[sectionIdx] === 0 && (sectionTimeLimit[sectionIdx] || 0) > 0) {
      if (sectionIdx < pattern.sections.length - 1) {
        setLockedSections((prev) => {
          const n = [...prev]
          n[sectionIdx] = true
          return n
        })
        setSectionIdx((s) => s + 1)
        setQIdx(0)
        qStartRef.current = Date.now()
      } else {
        finishMock()
      }
    }
  }, [finishMock, pattern.sections.length, running, sectionIdx, sectionTimeLeft, sectionTimeLimit])

  const handleSelectOption = (q: Question, optIdx: number) => {
    const alreadyAnswered = answers[q.id] !== undefined
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
    if (!alreadyAnswered && onRecordAttempt) {
      const elapsed = Math.max(1000, Date.now() - qStartRef.current)
      onRecordAttempt(q, optIdx, elapsed)
      qStartRef.current = Date.now()
    }
  }

  const advanceSection = () => {
    if (sectionIdx >= pattern.sections.length - 1) {
      finishMock()
      return
    }
    if (strictLock) {
      setLockedSections((prev) => {
        const n = [...prev]
        n[sectionIdx] = true
        return n
      })
    }
    setSectionIdx((s) => s + 1)
    setQIdx(0)
    qStartRef.current = Date.now()
  }

  // Active exam view
  if (running) {
    const curSec = pattern.sections[sectionIdx]
    const qs = sectionQs[sectionIdx] || []
    const curQ = qs[qIdx]
    const timeLeft = sectionTimeLeft[sectionIdx] ?? 0
    const lowTime = timeLeft <= 60

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {pattern.examName}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/30">
                {curSec.name}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Question {qIdx + 1} of {qs.length} · {negativeMarking ? '−0.25 negative marking' : 'No negative marking'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1.5 rounded-lg font-mono text-sm font-semibold tabular-nums border inline-flex items-center gap-1.5 ${
                lowTime
                  ? 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> {fmtTime(timeLeft)}
            </span>
            <button
              onClick={finishMock}
              className="h-9 px-3 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90 transition"
            >
              Submit Exam
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {pattern.sections.map((s, idx) => {
            const locked = lockedSections[idx]
            const active = idx === sectionIdx
            const secQs = sectionQs[idx] || []
            const doneCount = secQs.filter((q) => answers[q.id] !== undefined).length
            return (
              <button
                key={s.id}
                disabled={locked || (strictLock && idx !== sectionIdx)}
                onClick={() => {
                  setSectionIdx(idx)
                  setQIdx(0)
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white font-medium'
                    : locked || (strictLock && idx !== sectionIdx)
                    ? 'border-zinc-200 dark:border-zinc-800 text-zinc-400 opacity-60 cursor-not-allowed'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 hover:border-blue-500/40'
                }`}
              >
                {locked && <Lock className="w-3 h-3" />}
                <span>{s.name}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {doneCount}/{secQs.length}
                </span>
              </button>
            )
          })}
        </div>

        {/* Question Card */}
        {curQ && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
              <span>{curQ.tag}</span>
              <span className="inline-flex items-center gap-1">
                {curQ.source === 'ai' ? (
                  <>
                    <Sparkles className="w-3 h-3 text-indigo-500" /> AI Simulation
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3 h-3 text-emerald-500" /> Verified Bank
                  </>
                )}
              </span>
            </div>

            <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50 leading-relaxed">
              {curQ.prompt}
            </p>

            <div className="space-y-2">
              {curQ.options.map((opt, idx) => {
                const selected = answers[curQ.id] === idx
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(curQ, idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition flex items-center gap-2.5 ${
                      selected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 font-medium'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-md border border-current/25 flex items-center justify-center font-mono text-[10px] shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <button
                disabled={qIdx === 0 || (pattern.noBackNavigation && strictLock)}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
                className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              {qIdx < qs.length - 1 ? (
                <button
                  onClick={() => setQIdx((i) => i + 1)}
                  className="h-8 px-3.5 rounded-lg bg-blue-600 text-white text-xs font-medium inline-flex items-center gap-1 hover:bg-blue-700 transition"
                >
                  Next Question <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={advanceSection}
                  className="h-8 px-3.5 rounded-lg bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1 hover:bg-emerald-700 transition"
                >
                  {sectionIdx < pattern.sections.length - 1 ? 'Lock & Next Section' : 'Finish & View Report'}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header & Company Picker */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-blue-600" />
              Company Mock Examinations
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Sectional timed simulations grounded in reported 2026 placement patterns. Practice Arena remains unchanged.
            </p>
          </div>
          {onOpenCoding && (
            <button
              onClick={onOpenCoding}
              className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-blue-500/40 transition"
            >
              Open Coding Round →
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {MOCK_EXAM_PATTERNS.map((p) => {
            const active = p.slug === selectedSlug
            return (
              <button
                key={p.slug}
                onClick={() => setSelectedSlug(p.slug)}
                className={`p-3 rounded-lg border text-left transition ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">{p.companyName}</div>
                <div className="text-[10px] text-zinc-500 truncate mt-0.5">{p.tier}</div>
              </button>
            )
          })}
        </div>

        {/* Source & Transparency Banner */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {pattern.examName}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border inline-flex items-center gap-1 ${
                  pattern.patternStatus === 'reported_pattern'
                    ? 'border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30'
                    : 'border-amber-500/30 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30'
                }`}
              >
                {pattern.patternStatus === 'reported_pattern' ? (
                  <>
                    <ShieldCheck className="w-3 h-3" /> Reported Pattern
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3 h-3" /> Varies by Drive Invite
                  </>
                )}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-blue-500/30 text-blue-600 dark:text-blue-400">
                {simulationMode === 'verified_bank' ? 'Curated Bank Questions' : 'AI Simulation Mode'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">
              Pattern checked: {pattern.lastUpdated}
            </span>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {pattern.verificationNote}
          </p>
          <a
            href={pattern.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
          >
            Source: {pattern.sourceName} <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Configurable Pattern Options */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
              Sections & Sectional Timers
            </div>
            <div className="space-y-1.5">
              {pattern.sections.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">{s.name}</div>
                    {s.note && <div className="text-[10px] text-zinc-500">{s.note}</div>}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500 shrink-0 ml-2 tabular-nums">
                    {Math.max(2, Math.round(s.defaultQuestions * scaleMultiplier))} Qs ·{' '}
                    {Math.max(1, Math.round(s.defaultMinutes * scaleMultiplier))}m
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-950/30 p-3.5 space-y-3">
            <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Exam Configuration
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">Length / Timer Scale</span>
              <div className="flex gap-1">
                {[0.5, 1, 1.5].map((m) => (
                  <button
                    key={m}
                    onClick={() => setScaleMultiplier(m)}
                    className={`h-7 px-2.5 rounded-md font-mono text-[10px] border transition ${
                      scaleMultiplier === m
                        ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                    }`}
                  >
                    {m === 0.5 ? 'Quick' : m === 1 ? 'Standard' : 'Extended'}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-zinc-600 dark:text-zinc-400">Negative marking (−0.25/wrong)</span>
              <input
                type="checkbox"
                checked={negativeMarking}
                onChange={(e) => setNegativeMarking(e.target.checked)}
                className="accent-blue-600"
              />
            </label>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-zinc-600 dark:text-zinc-400">Strict section lock (exam mode)</span>
              <input
                type="checkbox"
                checked={strictLock}
                onChange={(e) => setStrictLock(e.target.checked)}
                className="accent-blue-600"
              />
            </label>

            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">Question Source</span>
              <select
                value={simulationMode}
                onChange={(e) => setSimulationMode(e.target.value as 'verified_bank' | 'mixed_ai_simulation')}
                className="h-7 px-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-[11px]"
              >
                <option value="verified_bank">Verified Curated Bank</option>
                <option value="mixed_ai_simulation">AI Simulation Label</option>
              </select>
            </div>

            <button
              onClick={startMock}
              className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5" /> Start {pattern.companyName} Mock Exam
            </button>
          </div>
        </div>
      </div>

      {/* Latest Report */}
      {latestReport && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/15 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                {latestReport.examName} — Performance Report
              </h3>
              <p className="text-[11px] text-zinc-500">
                Score {latestReport.rawScore}/{latestReport.maxScore} · {latestReport.accuracy}% accuracy ·{' '}
                {fmtTime(latestReport.totalTimeSec)} used
              </p>
            </div>
            <button
              onClick={startMock}
              className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retake Mock
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {latestReport.sections.map((s) => (
              <div
                key={s.sectionId}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3 space-y-1"
              >
                <div className="text-[11px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {s.name}
                </div>
                <div className="text-base font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {s.score}/{s.maxScore}
                </div>
                <div className="text-[10px] font-mono text-zinc-500">
                  {s.accuracy}% acc · {fmtTime(s.timeUsedSec)} / {fmtTime(s.timeLimitSec)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Reports History */}
      {reports.length > 0 && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Recent Mock Exam History ({reports.length})
          </h3>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {reports.slice(0, 8).map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.examName}</span>
                  <span className="ml-2 text-[10px] font-mono text-zinc-400">
                    {new Date(r.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div className="font-mono text-[11px] tabular-nums flex items-center gap-3">
                  <span className="text-zinc-500">{fmtTime(r.totalTimeSec)}</span>
                  <span className={r.accuracy >= 70 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                    {r.rawScore}/{r.maxScore} ({r.accuracy}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
