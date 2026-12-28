import type { MockExamReport } from '../data/mockExamPatterns'
import type { CategoryStat, QuestionCategory } from '../types'

const ALL_CATS: Exclude<QuestionCategory, 'mixed' | 'missed'>[] = [
  'quant',
  'reasoning',
  'grammar',
  'vocab',
  'corporate',
  'core',
]

const CAT_NAMES: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, string> = {
  quant: 'Quantitative Aptitude',
  reasoning: 'Logical Reasoning',
  grammar: 'Grammar & Error Spotting',
  vocab: 'Vocabulary & Inference',
  corporate: 'Corporate Communication',
  core: 'Core CS & Pseudocode',
}

export interface ReadinessPillar {
  id: string
  label: string
  weight: number
  score: number // 0..weight
  pct: number // 0..100
  formula: string
  detail: string
}

export interface ReadinessResult {
  totalScore: number // 0..100
  band: 'Not Ready' | 'Building Base' | 'On Track' | 'Drive Ready'
  pillars: ReadinessPillar[]
}

/**
 * Transparent 4-pillar campus placement readiness score summing to 100.
 * Every point is derived deterministically from tracked user activity.
 */
export function computeReadiness(params: {
  totalAns: number
  totalCorrect: number
  catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, CategoryStat>
  mockReports: MockExamReport[]
  solvedCodingCount: number
  totalCodingProblems: number
  streak: number
  roadmapDoneCount: number
  roadmapTotalCount: number
}): ReadinessResult {
  const {
    totalAns,
    totalCorrect,
    catStats,
    mockReports,
    solvedCodingCount,
    totalCodingProblems,
    streak,
    roadmapDoneCount,
    roadmapTotalCount,
  } = params

  // 1. Accuracy (35 pts) — Laplace-like sample confidence so 2/2 isn't treated as 100%
  const rawAcc = totalAns > 0 ? totalCorrect / totalAns : 0
  const sampleFactor = Math.min(1, totalAns / 20)
  const accPct = Math.round(rawAcc * 100 * (0.4 + 0.6 * sampleFactor))
  const accScore = Math.round((accPct / 100) * 35)

  // 2. Category Coverage (20 pts) — categories with >= 3 attempts
  const covered = ALL_CATS.filter((c) => (catStats[c]?.a || 0) >= 3).length
  const covPct = Math.round((covered / ALL_CATS.length) * 100)
  const covScore = Math.round((covPct / 100) * 20)

  // 3. Mock Exam Performance (20 pts) — average of last 3 mock reports
  const recentMocks = mockReports.slice(0, 3)
  const mockPct =
    recentMocks.length > 0
      ? Math.round(recentMocks.reduce((s, r) => s + r.accuracy, 0) / recentMocks.length)
      : 0
  const mockScore = Math.round((mockPct / 100) * 20)

  // 4. Coding & Consistency (25 pts) — 15 pts coding + 5 pts streak (cap 7d) + 5 pts roadmap
  const codingRatio = totalCodingProblems > 0 ? Math.min(1, solvedCodingCount / totalCodingProblems) : 0
  const streakRatio = Math.min(1, streak / 7)
  const roadRatio = roadmapTotalCount > 0 ? Math.min(1, roadmapDoneCount / roadmapTotalCount) : 0
  const ccScore = Math.round(codingRatio * 15 + streakRatio * 5 + roadRatio * 5)
  const ccPct = Math.round((ccScore / 25) * 100)

  const totalScore = Math.min(100, accScore + covScore + mockScore + ccScore)
  const band: ReadinessResult['band'] =
    totalScore >= 80
      ? 'Drive Ready'
      : totalScore >= 60
      ? 'On Track'
      : totalScore >= 35
      ? 'Building Base'
      : 'Not Ready'

  return {
    totalScore,
    band,
    pillars: [
      {
        id: 'accuracy',
        label: 'Core Accuracy',
        weight: 35,
        score: accScore,
        pct: accPct,
        formula: 'accuracy × (0.4 + 0.6 × min(1, attempts / 20))',
        detail: `${totalCorrect}/${totalAns} correct (${Math.round(rawAcc * 100)}% raw)`,
      },
      {
        id: 'coverage',
        label: 'Syllabus Coverage',
        weight: 20,
        score: covScore,
        pct: covPct,
        formula: 'categories with ≥ 3 attempts / 6',
        detail: `${covered}/6 categories assessed`,
      },
      {
        id: 'mocks',
        label: 'Mock Exam Accuracy',
        weight: 20,
        score: mockScore,
        pct: mockPct,
        formula: 'avg accuracy of latest 3 company mocks',
        detail:
          recentMocks.length > 0
            ? `${recentMocks.length} mock${recentMocks.length === 1 ? '' : 's'} completed`
            : 'Complete 1 company mock to score',
      },
      {
        id: 'coding_consistency',
        label: 'Coding & Consistency',
        weight: 25,
        score: ccScore,
        pct: ccPct,
        formula: 'coding (15) + 7d streak (5) + roadmap (5)',
        detail: `${solvedCodingCount}/${totalCodingProblems} coding · ${streak}d streak · ${roadmapDoneCount}/${roadmapTotalCount} tasks`,
      },
    ],
  }
}

export interface StudyPlanBlock {
  id: string
  dayOffset: number
  dateLabel: string
  phase: 'Foundation Repair' | 'Timed Simulation' | 'Final Revision'
  totalMinutes: number
  tasks: Array<{
    id: string
    label: string
    minutes: number
    targetView: 'practice' | 'mock_exam' | 'coding' | 'speaking'
    focusCategory?: Exclude<QuestionCategory, 'mixed' | 'missed'>
  }>
}

/**
 * Generates a deterministic personalized study schedule from target placement date,
 * daily study hours, and student weak categories.
 */
export function generateStudyPlan(params: {
  targetDriveDate: string
  hoursPerDay: number
  catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, CategoryStat>
  nowMs?: number
}): { daysRemaining: number; weakOrder: Exclude<QuestionCategory, 'mixed' | 'missed'>[]; days: StudyPlanBlock[] } {
  const now = params.nowMs ?? Date.now()
  const parsedDrive = params.targetDriveDate ? new Date(`${params.targetDriveDate}T00:00:00`).getTime() : NaN
  const daysRemaining = Number.isFinite(parsedDrive)
    ? Math.max(1, Math.min(180, Math.ceil((parsedDrive - now) / (24 * 60 * 60 * 1000))))
    : 14

  const hours = Math.max(1, Math.min(8, Number(params.hoursPerDay) || 2))
  const totalMinutes = Math.round(hours * 60)

  // Sort categories weakest-first (unassessed treated as 50% priority baseline)
  const weakOrder = [...ALL_CATS].sort((a, b) => {
    const sa = params.catStats[a] || { a: 0, c: 0 }
    const sb = params.catStats[b] || { a: 0, c: 0 }
    const pa = sa.a >= 2 ? sa.c / sa.a : 0.48
    const pb = sb.a >= 2 ? sb.c / sb.a : 0.48
    return pa - pb || sa.a - sb.a
  })

  const horizon = Math.min(daysRemaining, 10)
  const days: StudyPlanBlock[] = []

  for (let i = 0; i < horizon; i++) {
    const d = new Date(now + i * 24 * 60 * 60 * 1000)
    const dateLabel = d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })
    const progressRatio = (i + 1) / horizon
    const phase: StudyPlanBlock['phase'] =
      progressRatio <= 0.4
        ? 'Foundation Repair'
        : progressRatio <= 0.8
        ? 'Timed Simulation'
        : 'Final Revision'

    const focusCat = weakOrder[i % Math.min(3, weakOrder.length)]
    const secondCat = weakOrder[(i + 1) % weakOrder.length]

    const weakMins = Math.round(totalMinutes * 0.4)
    const codingMins = Math.round(totalMinutes * 0.3)
    const mockOrCommMins = Math.max(15, totalMinutes - weakMins - codingMins)

    const tasks: StudyPlanBlock['tasks'] = [
      {
        id: `d${i}-weak`,
        label: `Drill ${CAT_NAMES[focusCat]} (weakest topic)`,
        minutes: weakMins,
        targetView: 'practice',
        focusCategory: focusCat,
      },
      {
        id: `d${i}-code`,
        label:
          phase === 'Final Revision'
            ? 'Re-solve 1 missed Coding Arena problem'
            : 'Solve 1–2 Coding Arena problems with hidden tests',
        minutes: codingMins,
        targetView: 'coding',
      },
      phase === 'Foundation Repair'
        ? {
            id: `d${i}-sec`,
            label: `Reinforce ${CAT_NAMES[secondCat]} + review Error Track`,
            minutes: mockOrCommMins,
            targetView: 'practice',
            focusCategory: secondCat,
          }
        : phase === 'Timed Simulation'
        ? {
            id: `d${i}-mock`,
            label: i % 2 === 0 ? 'Take 1 timed Company Mock Exam' : 'Essay / Speaking drill (Wipro & Deloitte)',
            minutes: mockOrCommMins,
            targetView: i % 2 === 0 ? 'mock_exam' : 'speaking',
          }
        : {
            id: `d${i}-rev`,
            label: 'Timed full company mock + review weak mistakes',
            minutes: mockOrCommMins,
            targetView: 'mock_exam',
          },
    ]

    days.push({
      id: `plan-day-${i}`,
      dayOffset: i,
      dateLabel,
      phase,
      totalMinutes,
      tasks,
    })
  }

  return { daysRemaining, weakOrder, days }
}
