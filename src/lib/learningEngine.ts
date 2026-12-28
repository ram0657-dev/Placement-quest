import type { DifficultyLevel, ErrorType, QuestionAttempt, QuestionCategory } from '../types'

export const PHASE_TARGET_SEC: Record<DifficultyLevel, number> = {
  1: 45,
  2: 60,
  3: 75,
  4: 90,
}

const DIFF_WEIGHT: Record<DifficultyLevel, number> = {
  1: 0.75,
  2: 1.0,
  3: 1.25,
  4: 1.5,
}

const ALL_CATEGORIES: Exclude<QuestionCategory, 'mixed' | 'missed'>[] = [
  'quant',
  'reasoning',
  'grammar',
  'vocab',
  'corporate',
  'core',
]

export type MasteryLevel = 'Unassessed' | 'Needs Work' | 'Developing' | 'Proficient' | 'Mastered'

export interface TopicMastery {
  tag: string
  category: string
  attempts: number
  correct: number
  wrong: number
  accuracy: number
  avgSec: number
  avgTargetSec: number
  masteryScore: number // 0–100 weighted by accuracy, difficulty, speed & sample size
  level: MasteryLevel
  recurringMistake: string | null
  lastAttemptAt: string
}

export interface SpacedReviewItem {
  questionId: string
  tag: string
  category: string
  difficulty: DifficultyLevel
  prompt: string
  wrongCount: number
  correctStreak: number
  intervalDays: number
  nextDueAtMs: number
  isDue: boolean
  overdueDays: number
  statusLabel: string
}

export interface DifficultyRecommendation {
  recommended: DifficultyLevel
  confidence: 'low' | 'medium' | 'high'
  reason: string
  recentAccuracy: number
  avgSec: number
  sampleSize: number
}

export interface DailyPlanSlot {
  category: Exclude<QuestionCategory, 'mixed' | 'missed'>
  count: number
  sharePct: number
  focusReason: string
}

export interface AdaptiveLearningSummary {
  topicMastery: TopicMastery[]
  reviewQueue: SpacedReviewItem[]
  dueReviewCount: number
  recommendation: DifficultyRecommendation
  dailyDistribution: DailyPlanSlot[]
  insufficientEvidenceCount: number
}

/**
 * Evidence-based error classification.
 * NEVER arbitrarily assigns 'careless' or 'concept_gap' without supporting evidence.
 */
export function classifyErrorEvidence(params: {
  isCorrect: boolean
  secs: number
  targetSec: number
  previouslyMissedQuestion: boolean
  priorTagAttempts: number
  priorTagWrong: number
}): ErrorType | null {
  if (params.isCorrect) return null

  const { secs, targetSec, previouslyMissedQuestion, priorTagAttempts, priorTagWrong } = params
  const priorTagErrRate = priorTagAttempts > 0 ? priorTagWrong / priorTagAttempts : 0

  // Strong timing evidence: answered too fast to solve properly
  if (secs < 10) return 'rushed'

  // Strong timing evidence: exceeded benchmark meaningfully
  if (secs > Math.round(targetSec * 1.1)) return 'time_pressure'

  // Multi-attempt evidence: repeated miss on same question or recurring topic struggle
  if (previouslyMissedQuestion || (priorTagAttempts >= 2 && priorTagWrong >= 2 && priorTagErrRate >= 0.5)) {
    return 'concept_gap'
  }

  // Evidence that student usually knows the topic well (slip/trap rather than concept gap)
  if (priorTagAttempts >= 3 && priorTagErrRate <= 0.25) {
    return 'careless'
  }

  // Not enough evidence yet — avoid guessing!
  return null
}

/**
 * Computes topic-wise mastery scores (0–100) using difficulty weighting,
 * speed efficiency, and Laplace smoothing so 1/1 is not treated as 100% mastery.
 */
export function computeTopicMastery(attempts: QuestionAttempt[]): TopicMastery[] {
  const groups: Record<string, QuestionAttempt[]> = {}
  for (const a of attempts) {
    const key = a.tag || a.category
    if (!groups[key]) groups[key] = []
    groups[key].push(a)
  }

  return Object.entries(groups)
    .map(([tag, list]) => {
      const sorted = [...list].sort(
        (a, b) => new Date(b.attempted_at).getTime() - new Date(a.attempted_at).getTime()
      )
      const n = sorted.length
      const correct = sorted.filter((x) => x.is_correct).length
      const wrong = n - correct
      const accuracy = n > 0 ? Math.round((correct / n) * 100) : 0
      const avgSec = n > 0 ? Math.round(sorted.reduce((s, x) => s + x.time_taken_ms, 0) / n / 1000) : 0
      const avgTargetSec =
        n > 0
          ? Math.round(
              sorted.reduce((s, x) => s + (PHASE_TARGET_SEC[x.difficulty] || 60), 0) / n
            )
          : 60

      // Difficulty-weighted Laplace-smoothed score: (weightedCorrect + 1) / (weightedTotal + 2)
      let weightedCorrect = 0
      let weightedTotal = 0
      for (const item of sorted) {
        const w = DIFF_WEIGHT[item.difficulty] || 1
        weightedTotal += w
        if (item.is_correct) weightedCorrect += w
      }
      const smoothedAcc = (weightedCorrect + 1) / (weightedTotal + 2)

      // Small speed factor capped in [0.9, 1.08]
      const speedRatio = avgTargetSec > 0 ? avgSec / avgTargetSec : 1
      const speedFactor =
        speedRatio <= 0.9 ? 1.06 : speedRatio <= 1.15 ? 1.0 : speedRatio <= 1.4 ? 0.94 : 0.9

      const masteryScore = Math.min(100, Math.max(0, Math.round(smoothedAcc * 100 * speedFactor)))

      let level: MasteryLevel = 'Unassessed'
      if (n >= 2) {
        if (masteryScore >= 85) level = 'Mastered'
        else if (masteryScore >= 70) level = 'Proficient'
        else if (masteryScore >= 45) level = 'Developing'
        else level = 'Needs Work'
      }

      // Recurring mistake pattern only when >= 2 mistakes carry the same classified evidence
      const errCounts: Record<string, number> = {}
      for (const x of sorted) {
        if (!x.is_correct && x.error_type) {
          errCounts[x.error_type] = (errCounts[x.error_type] || 0) + 1
        }
      }
      const topRecurring = Object.entries(errCounts)
        .filter(([, c]) => c >= 2)
        .sort((a, b) => b[1] - a[1])[0]

      return {
        tag,
        category: sorted[0]?.category || 'quant',
        attempts: n,
        correct,
        wrong,
        accuracy,
        avgSec,
        avgTargetSec,
        masteryScore,
        level,
        recurringMistake: topRecurring ? `${topRecurring[0].replace('_', ' ')} (${topRecurring[1]}×)` : null,
        lastAttemptAt: sorted[0]?.attempted_at || '',
      }
    })
    .sort((a, b) => a.masteryScore - b.masteryScore || b.wrong - a.wrong)
}

/**
 * SM-2-inspired spaced repetition schedule computed purely from attempt history.
 * Missed questions are due immediately (0–1d); consecutive correct reviews expand
 * interval: 1d -> 3d -> 7d -> 14d -> 30d.
 */
export function computeSpacedRepetitionQueue(
  attempts: QuestionAttempt[],
  nowMs = Date.now()
): SpacedReviewItem[] {
  const byQ: Record<string, QuestionAttempt[]> = {}
  for (const a of attempts) {
    if (!a.question_id) continue
    if (!byQ[a.question_id]) byQ[a.question_id] = []
    byQ[a.question_id].push(a)
  }

  const INTERVALS = [0, 1, 3, 7, 14, 30]
  const items: SpacedReviewItem[] = []

  for (const [questionId, list] of Object.entries(byQ)) {
    const chrono = [...list].sort(
      (a, b) => new Date(a.attempted_at).getTime() - new Date(b.attempted_at).getTime()
    )
    const wrongCount = chrono.filter((x) => !x.is_correct).length
    if (wrongCount === 0) continue // only schedule previously missed questions

    let correctStreak = 0
    for (const entry of chrono) {
      if (entry.is_correct) correctStreak++
      else correctStreak = 0
    }

    const latest = chrono[chrono.length - 1]
    const lastMs = new Date(latest.attempted_at).getTime()
    const intervalDays = latest.is_correct
      ? INTERVALS[Math.min(correctStreak, INTERVALS.length - 1)]
      : 0
    const nextDueAtMs = lastMs + intervalDays * 24 * 60 * 60 * 1000
    const diffMs = nowMs - nextDueAtMs
    const isDue = !latest.is_correct || diffMs >= 0
    const overdueDays = diffMs > 0 ? Math.floor(diffMs / (24 * 60 * 60 * 1000)) : 0

    items.push({
      questionId,
      tag: latest.tag,
      category: latest.category,
      difficulty: latest.difficulty,
      prompt: latest.prompt,
      wrongCount,
      correctStreak,
      intervalDays,
      nextDueAtMs,
      isDue,
      overdueDays,
      statusLabel: !latest.is_correct
        ? wrongCount >= 2
          ? 'Due now · Repeat miss'
          : 'Due now'
        : isDue
        ? `Due for review (${intervalDays}d)`
        : `Next review in ${Math.max(1, Math.ceil((nextDueAtMs - nowMs) / (24 * 60 * 60 * 1000)))}d`,
    })
  }

  return items.sort((a, b) => {
    if (a.isDue !== b.isDue) return a.isDue ? -1 : 1
    if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount
    return a.nextDueAtMs - b.nextDueAtMs
  })
}

/**
 * Recommends a suitable difficulty level (P1–P4) based on recent accuracy,
 * solving speed relative to benchmark, and minimum sample size (>= 4 attempts).
 */
export function recommendDifficulty(
  attempts: QuestionAttempt[],
  currentPhase: DifficultyLevel = 1
): DifficultyRecommendation {
  const recent = [...attempts]
    .sort((a, b) => new Date(b.attempted_at).getTime() - new Date(a.attempted_at).getTime())
    .slice(0, 15)

  const n = recent.length
  if (n < 4) {
    return {
      recommended: currentPhase,
      confidence: 'low',
      reason: `Need ${4 - n} more attempt${4 - n === 1 ? '' : 's'} for a reliable difficulty recommendation.`,
      recentAccuracy: n > 0 ? Math.round((recent.filter((x) => x.is_correct).length / n) * 100) : 0,
      avgSec: n > 0 ? Math.round(recent.reduce((s, x) => s + x.time_taken_ms, 0) / n / 1000) : 0,
      sampleSize: n,
    }
  }

  const right = recent.filter((x) => x.is_correct).length
  const acc = Math.round((right / n) * 100)
  const avgSec = Math.round(recent.reduce((s, x) => s + x.time_taken_ms, 0) / n / 1000)
  const targetSec = PHASE_TARGET_SEC[currentPhase] || 60

  let recommended: DifficultyLevel = currentPhase
  let reason = `Steady at P${currentPhase} (${acc}% accuracy, ${avgSec}s avg vs ${targetSec}s target).`

  if (acc >= 80 && avgSec <= targetSec * 1.05 && currentPhase < 4) {
    recommended = (currentPhase + 1) as DifficultyLevel
    reason = `Strong mastery (${acc}% accuracy at ${avgSec}s avg). Ready to step up to P${recommended}.`
  } else if (acc < 45 && currentPhase > 1) {
    recommended = (currentPhase - 1) as DifficultyLevel
    reason = `Accuracy dipped to ${acc}% on recent set. Consolidate fundamentals at P${recommended} first.`
  } else if (acc >= 70 && avgSec > targetSec * 1.2) {
    reason = `Good accuracy (${acc}%), but pacing (${avgSec}s vs ${targetSec}s target) needs speed drills before moving up.`
  } else if (acc >= 70 && currentPhase < 4) {
    reason = `Close to stepping up (${acc}% accuracy). Push consistency above 80% to unlock P${currentPhase + 1}.`
  }

  return {
    recommended,
    confidence: n >= 10 ? 'high' : 'medium',
    reason,
    recentAccuracy: acc,
    avgSec,
    sampleSize: n,
  }
}

/**
 * Generates a personalized daily question allocation across the 6 categories
 * based on student weaknesses and days remaining until target placement drive.
 */
export function computeDailyDistribution(params: {
  dailyGoal: number
  catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, { a: number; c: number }>
  daysToDrive?: number
}): DailyPlanSlot[] {
  const goal = Math.max(6, params.dailyGoal || 15)
  const urgentDrive = typeof params.daysToDrive === 'number' && params.daysToDrive <= 30

  const weights: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, { w: number; reason: string }> = {
    quant: { w: 1.0, reason: 'Balanced baseline' },
    reasoning: { w: 1.0, reason: 'Balanced baseline' },
    grammar: { w: 0.85, reason: 'Balanced baseline' },
    vocab: { w: 0.75, reason: 'Balanced baseline' },
    corporate: { w: 0.75, reason: 'Balanced baseline' },
    core: { w: urgentDrive ? 1.35 : 1.05, reason: urgentDrive ? 'Drive-priority Core CS' : 'Balanced baseline' },
  }

  for (const cat of ALL_CATEGORIES) {
    const st = params.catStats[cat] || { a: 0, c: 0 }
    if (st.a >= 3) {
      const acc = st.c / st.a
      if (acc < 0.5) {
        weights[cat] = { w: weights[cat].w + 0.9, reason: `High priority (${Math.round(acc * 100)}% acc)` }
      } else if (acc < 0.7) {
        weights[cat] = { w: weights[cat].w + 0.45, reason: `Reinforce (${Math.round(acc * 100)}% acc)` }
      } else if (acc >= 0.85) {
        weights[cat] = { w: Math.max(0.45, weights[cat].w - 0.25), reason: `Maintenance (${Math.round(acc * 100)}% acc)` }
      }
    } else if (st.a === 0) {
      weights[cat] = { w: weights[cat].w + 0.2, reason: 'Unassessed — build baseline' }
    }
  }

  const totalWeight = ALL_CATEGORIES.reduce((s, c) => s + weights[c].w, 0)
  const raw = ALL_CATEGORIES.map((c) => ({
    cat: c,
    exact: (weights[c].w / totalWeight) * goal,
    reason: weights[c].reason,
  }))

  // Largest-remainder allocation guaranteeing exact sum === goal and min 1 per category
  const counts = raw.map((r) => Math.max(1, Math.floor(r.exact)))
  let diff = goal - counts.reduce((s, n) => s + n, 0)
  const remainders = raw
    .map((r, i) => ({ i, rem: r.exact - Math.floor(r.exact) }))
    .sort((a, b) => b.rem - a.rem)

  let ptr = 0
  while (diff > 0) {
    counts[remainders[ptr % remainders.length].i]++
    diff--
    ptr++
  }
  while (diff < 0) {
    const maxIdx = counts.indexOf(Math.max(...counts))
    if (counts[maxIdx] > 1) {
      counts[maxIdx]--
      diff++
    } else {
      break
    }
  }

  return ALL_CATEGORIES.map((cat, i) => ({
    category: cat,
    count: counts[i],
    sharePct: Math.round((counts[i] / goal) * 100),
    focusReason: weights[cat].reason,
  })).sort((a, b) => b.count - a.count)
}

export function buildAdaptiveSummary(params: {
  attempts: QuestionAttempt[]
  currentPhase: DifficultyLevel
  dailyGoal: number
  catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, { a: number; c: number }>
  daysToDrive?: number
  nowMs?: number
}): AdaptiveLearningSummary {
  const topicMastery = computeTopicMastery(params.attempts)
  const reviewQueue = computeSpacedRepetitionQueue(params.attempts, params.nowMs)
  const recommendation = recommendDifficulty(params.attempts, params.currentPhase)
  const dailyDistribution = computeDailyDistribution({
    dailyGoal: params.dailyGoal,
    catStats: params.catStats,
    daysToDrive: params.daysToDrive,
  })
  const insufficientEvidenceCount = params.attempts.filter((a) => !a.is_correct && !a.error_type).length

  return {
    topicMastery,
    reviewQueue,
    dueReviewCount: reviewQueue.filter((r) => r.isDue).length,
    recommendation,
    dailyDistribution,
    insufficientEvidenceCount,
  }
}
