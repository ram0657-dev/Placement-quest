import type { DifficultyLevel, Question, QuestionCategory } from '../types'

const VALID_CATEGORIES = new Set<Exclude<QuestionCategory, 'mixed' | 'missed'>>([
  'quant',
  'reasoning',
  'grammar',
  'vocab',
  'corporate',
  'core',
])

export function normalizeText(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[`'"“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenSet(input: string): Set<string> {
  const tokens = normalizeText(input)
    .split(' ')
    .filter((w) => w.length > 2)
  return new Set(tokens)
}

/**
 * Creates a structural template fingerprint by replacing numeric values,
 * currencies, percentages, and units so questions differing only in numbers
 * are caught as duplicates.
 */
export function normalizeTemplate(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/₹|\$|€|£/g, ' ')
    .replace(/\b\d+(\.\d+)?\s*(%|km\/h|m\/s|hrs?|hours?|mins?|minutes?|secs?|seconds?|days?|years?|months?|cm|m|kg|g|l|ml|w|words?)?\b/g, ' NUM ')
    .replace(/[`'"“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function templateTokenSet(input: string): Set<string> {
  return new Set(
    normalizeTemplate(input)
      .split(' ')
      .filter((w) => w.length > 2 && w !== 'num')
  )
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenSet(a)
  const setB = tokenSet(b)
  if (setA.size === 0 || setB.size === 0) return 0
  let intersection = 0
  for (const w of setA) {
    if (setB.has(w)) intersection++
  }
  const union = setA.size + setB.size - intersection
  return union === 0 ? 0 : intersection / union
}

export function templateSimilarity(a: string, b: string): number {
  const setA = templateTokenSet(a)
  const setB = templateTokenSet(b)
  if (setA.size < 4 || setB.size < 4) return 0
  let intersection = 0
  for (const w of setA) {
    if (setB.has(w)) intersection++
  }
  const union = setA.size + setB.size - intersection
  return union === 0 ? 0 : intersection / union
}

export interface ValidationResult {
  valid: boolean
  reason?: string
  question?: Question
}

/**
 * Strictly validates a single question before displaying it to students.
 * Rejects malformed prompts, missing/duplicate options, invalid answer_index,
 * or empty explanations instead of silently coercing answer_index to 0.
 */
export function validateQuestion(
  raw: any,
  fallbackCategory: Exclude<QuestionCategory, 'mixed' | 'missed'> = 'quant',
  defaultDifficulty: DifficultyLevel = 1
): ValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, reason: 'not_an_object' }
  }

  const prompt = String(raw.prompt ?? '').trim()
  if (prompt.length < 12) {
    return { valid: false, reason: 'prompt_too_short' }
  }

  if (!Array.isArray(raw.options) || raw.options.length !== 4) {
    return { valid: false, reason: 'options_must_be_4' }
  }

  const options = raw.options.map((o: any) => String(o ?? '').trim())
  if (options.some((o: string) => o.length === 0)) {
    return { valid: false, reason: 'empty_option' }
  }

  const uniqueOpts = new Set(options.map((o: string) => normalizeText(o)))
  if (uniqueOpts.size !== 4) {
    return { valid: false, reason: 'duplicate_options' }
  }

  // Strict integer check — never silently coerce NaN / null / out-of-range to 0
  const idx = Number(raw.answer_index)
  if (
    raw.answer_index === null ||
    raw.answer_index === undefined ||
    raw.answer_index === '' ||
    !Number.isInteger(idx) ||
    idx < 0 ||
    idx > 3
  ) {
    return { valid: false, reason: 'invalid_answer_index' }
  }

  const explanation = String(raw.explanation ?? '').trim()
  if (explanation.length < 15) {
    return { valid: false, reason: 'explanation_too_short' }
  }

  const category = VALID_CATEGORIES.has(raw.category) ? raw.category : fallbackCategory
  const difficulty: DifficultyLevel = [1, 2, 3, 4].includes(Number(raw.difficulty))
    ? (Number(raw.difficulty) as DifficultyLevel)
    : defaultDifficulty

  const id = String(raw.id ?? '').trim()
  if (!id) {
    return { valid: false, reason: 'missing_id' }
  }

  return {
    valid: true,
    question: {
      id,
      category,
      tag: String(raw.tag || `P${difficulty}`).trim(),
      prompt,
      options,
      answer_index: idx,
      explanation,
      difficulty,
      source: raw.source === 'ai' ? 'ai' : 'bank',
    },
  }
}

export interface DedupeStats {
  accepted: Question[]
  rejectedInvalid: number
  rejectedDuplicate: number
  reasons: string[]
}

/**
 * Validates and deduplicates incoming questions against existing IDs,
 * exact normalized prompts, near-duplicate prompts (Jaccard >= 0.85),
 * and numeric-template duplicates differing only in numbers/units.
 */
export function filterValidUniqueQuestions(
  incoming: any[],
  existing: Array<{ id?: string; prompt?: string }> = [],
  fallbackCategory: Exclude<QuestionCategory, 'mixed' | 'missed'> = 'quant',
  defaultDifficulty: DifficultyLevel = 1
): DedupeStats {
  const seenIds = new Set<string>()
  const seenPrompts = new Set<string>()
  const priorPromptTexts: string[] = []

  for (const e of existing) {
    if (e.id) seenIds.add(String(e.id))
    if (e.prompt) {
      seenPrompts.add(normalizeText(e.prompt))
      priorPromptTexts.push(e.prompt)
    }
  }

  const accepted: Question[] = []
  let rejectedInvalid = 0
  let rejectedDuplicate = 0
  const reasons: string[] = []

  for (const raw of incoming) {
    const res = validateQuestion(raw, fallbackCategory, defaultDifficulty)
    if (!res.valid || !res.question) {
      rejectedInvalid++
      if (res.reason) reasons.push(res.reason)
      continue
    }

    const q = res.question
    const normPrompt = normalizeText(q.prompt)

    const isExactDup = seenIds.has(q.id) || seenPrompts.has(normPrompt)
    const isNearDup =
      !isExactDup && priorPromptTexts.some((prev) => jaccardSimilarity(prev, q.prompt) >= 0.85)
    const isTemplateDup =
      !isExactDup &&
      !isNearDup &&
      priorPromptTexts.some((prev) => templateSimilarity(prev, q.prompt) >= 0.85)

    if (isExactDup || isNearDup || isTemplateDup) {
      rejectedDuplicate++
      reasons.push(
        isExactDup ? 'duplicate_exact' : isNearDup ? 'duplicate_similar' : 'duplicate_template'
      )
      continue
    }

    seenIds.add(q.id)
    seenPrompts.add(normPrompt)
    priorPromptTexts.push(q.prompt)
    accepted.push(q)
  }

  return { accepted, rejectedInvalid, rejectedDuplicate, reasons }
}
