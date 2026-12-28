// Vercel Serverless Function: POST /api/generate-questions
// Uses Google Gemini API (Free Tier) with server-side GEMINI_API_KEY
// Includes timeouts, retry/backoff across model candidates, strict schema validation,
// and normalized + near-duplicate question filtering.

const PHASE_GUIDE = {
  1: {
    name: 'Phase 1 · Foundation',
    style: 'Conceptual clarity with subtle traps — no trivial one-liner arithmetic. Match TCS NQT Foundation / Wipro Aptitude level.',
    targetSec: 45,
  },
  2: {
    name: 'Phase 2 · Standard',
    style: 'Multi-step reasoning requiring 2–3 logical deductions. Realistic distractor options that catch common student mistakes. Match TCS NQT / Infosys SE level.',
    targetSec: 60,
  },
  3: {
    name: 'Phase 3 · Hard (Drive-Ready)',
    style: 'Challenging exam-grade problems with edge cases, combined concepts, or nuanced language traps. Match TCS NQT Advanced / Deloitte / HCLTech GET level.',
    targetSec: 75,
  },
  4: {
    name: 'Phase 4 · Elite (DSE / SP / GCC)',
    style: 'High-difficulty critical thinking questions testing deep mastery, optimization, algorithmic trade-offs, and time-pressured precision. Match Infosys DSE/SP & top GCC assessments.',
    targetSec: 90,
  },
}

const CATEGORY_GUIDE = {
  mixed: 'Balanced mix across Quantitative Aptitude, Logical Reasoning, Grammar/Verbal, Vocabulary, Corporate Communication, and Core CS/AI-era fundamentals.',
  quant: 'Quantitative Aptitude (percentages, ratios, P&L, time-speed-distance, work & pipes, permutations/combinations, probability, mixtures, data interpretation).',
  reasoning: 'Logical & Analytical Reasoning (syllogisms, seating arrangements, blood relations, coding-decoding, number/letter series, data sufficiency, statement-assumption).',
  grammar: 'English Grammar & Error Spotting (subject-verb agreement, modifiers, parallelism, tense sequence, prepositions, sentence correction, active/passive).',
  vocab: 'Contextual Vocabulary & Reading Inference (nuanced synonyms/antonyms in corporate context, tone, para-jumbles, cloze traps, idioms).',
  corporate: 'Corporate Communication & Workplace Judgment (professional email tone, stakeholder clarity, ethical trade-offs, Wipro formal style, STAR interview reasoning).',
  core: 'Core CS, SQL, OOP, OS, DBMS, DSA complexity, and modern AI-era engineering (RAG basics, API design, indexing, concurrency, debugging output traps).',
}

const VALID_CATS = new Set(['quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core'])
const REQUEST_TIMEOUT_MS = 12000

function normalizeText(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[`'"“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenSet(input) {
  return new Set(
    normalizeText(input)
      .split(' ')
      .filter((w) => w.length > 2)
  )
}

function normalizeTemplate(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/₹|\$|€|£/g, ' ')
    .replace(/\b\d+(\.\d+)?\s*(%|km\/h|m\/s|hrs?|hours?|mins?|minutes?|secs?|seconds?|days?|years?|months?|cm|m|kg|g|l|ml|w|words?)?\b/g, ' NUM ')
    .replace(/[`'"“”‘’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function templateTokenSet(input) {
  return new Set(
    normalizeTemplate(input)
      .split(' ')
      .filter((w) => w.length > 2 && w !== 'num')
  )
}

function jaccardSimilarity(a, b) {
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

function templateSimilarity(a, b) {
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function validateAndDedupeQuestions(parsed, existingPrompts, fallbackCategory, difficulty, dayKey, nonce, phaseName) {
  const seenPrompts = new Set(existingPrompts.map(normalizeText).filter(Boolean))
  const seenIds = new Set()
  const priorTexts = existingPrompts.filter((s) => typeof s === 'string' && s.trim().length > 0)

  const accepted = []
  let rejectedInvalid = 0
  let rejectedDuplicate = 0
  const rejectionReasons = []

  for (let i = 0; i < parsed.length; i++) {
    const q = parsed[i]
    if (!q || typeof q !== 'object') {
      rejectedInvalid++
      rejectionReasons.push('not_object')
      continue
    }

    const prompt = String(q.prompt ?? '').trim()
    if (prompt.length < 12) {
      rejectedInvalid++
      rejectionReasons.push('prompt_too_short')
      continue
    }

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      rejectedInvalid++
      rejectionReasons.push('bad_options_length')
      continue
    }

    const options = q.options.map((o) => String(o ?? '').trim())
    if (options.some((o) => o.length === 0)) {
      rejectedInvalid++
      rejectionReasons.push('empty_option')
      continue
    }

    const uniqueOpts = new Set(options.map(normalizeText))
    if (uniqueOpts.size !== 4) {
      rejectedInvalid++
      rejectionReasons.push('duplicate_options')
      continue
    }

    const rawIdx = q.answer_index
    const idx = Number(rawIdx)
    if (
      rawIdx === null ||
      rawIdx === undefined ||
      rawIdx === '' ||
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx > 3
    ) {
      rejectedInvalid++
      rejectionReasons.push('invalid_answer_index')
      continue
    }

    const explanation = String(q.explanation ?? '').trim()
    if (explanation.length < 15) {
      rejectedInvalid++
      rejectionReasons.push('explanation_too_short')
      continue
    }

    const id = String(q.id || `ai-${dayKey}-${fallbackCategory}-p${difficulty}-${nonce}-${i + 1}`).trim()
    const normPrompt = normalizeText(prompt)
    const isExactDup = seenIds.has(id) || seenPrompts.has(normPrompt)
    const isNearDup = !isExactDup && priorTexts.some((prev) => jaccardSimilarity(prev, prompt) >= 0.85)
    const isTemplateDup = !isExactDup && !isNearDup && priorTexts.some((prev) => templateSimilarity(prev, prompt) >= 0.85)

    if (isExactDup || isNearDup || isTemplateDup) {
      rejectedDuplicate++
      rejectionReasons.push(
        isExactDup ? 'duplicate_exact' : isNearDup ? 'duplicate_similar' : 'duplicate_template'
      )
      continue
    }

    seenIds.add(id)
    seenPrompts.add(normPrompt)
    priorTexts.push(prompt)

    accepted.push({
      id,
      category: VALID_CATS.has(q.category) ? q.category : (fallbackCategory === 'mixed' ? 'quant' : fallbackCategory),
      tag: String(q.tag || phaseName).trim(),
      prompt,
      options,
      answer_index: idx,
      explanation,
      difficulty,
      source: 'ai',
    })
  }

  return { accepted, rejectedInvalid, rejectedDuplicate, rejectionReasons }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY not configured on server',
      configured: false,
      retryable: false,
    })
  }

  try {
    let body
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {})
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body', retryable: false })
    }

    const category = CATEGORY_GUIDE[body.category] ? body.category : 'mixed'
    const difficulty = [1, 2, 3, 4].includes(Number(body.difficulty)) ? Number(body.difficulty) : 2
    const count = Math.min(10, Math.max(3, Number(body.count) || 8))
    const dayKey = String(body.dayKey || new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10))
    const userSeed = String(body.userSeed || 'guest').slice(0, 16)
    const weakTags = Array.isArray(body.weakTags) ? body.weakTags.slice(0, 5).map(String) : []
    const avoid = Array.isArray(body.existingPrompts)
      ? body.existingPrompts.slice(0, 20).map((s) => String(s).slice(0, 240))
      : []

    const company = body.company && body.company.name
      ? {
          slug: String(body.company.slug || 'company').slice(0, 32),
          name: String(body.company.name).slice(0, 60),
          focus: Array.isArray(body.company.focus) ? body.company.focus.slice(0, 5).map(String) : [],
          rounds: String(body.company.rounds || '').slice(0, 260),
        }
      : null
    const trends = Array.isArray(body.trends)
      ? body.trends.slice(0, 4).map((t) => String(t).slice(0, 180))
      : []

    const phase = PHASE_GUIDE[difficulty]
    const nonce = Math.random().toString(36).slice(2, 8)

    const prompt = `You are a senior Indian campus placement assessment designer (TCS NQT, Infosys DSE/SP, Deloitte, Wipro, and GCC hiring tests).

Generate exactly ${count} UNIQUE, REAL EXAM-GRADE multiple-choice questions for this session:
- Date: ${dayKey}
- Personalization seed: ${userSeed}-${nonce} (use this to vary scenarios, numbers, domains, and wording so every user gets distinct questions)
${company ? `- TARGET COMPANY DRILL: ${company.name}
- Company Round Pattern: ${company.rounds}
- Company Focus Topics (prioritize these heavily): ${company.focus.join(', ')}${trends.length > 0 ? `
- Current Hiring & Industry Trends to reflect in scenarios/topics:\n${trends.map((t) => `  * ${t}`).join('\n')}` : ''}` : `- Track: ${CATEGORY_GUIDE[category]}`}
- Difficulty Level: ${phase.name} — ${phase.style}
- Target solve time per question: ~${phase.targetSec}s
${weakTags.length > 0 ? `- Prioritize reinforcing these weak topics from the student's Error Analysis: ${weakTags.join(', ')}` : ''}
${avoid.length > 0 ? `- Do NOT repeat or closely paraphrase these recent questions:\n${avoid.slice(0, 12).map((a) => `  * ${a.slice(0, 120)}`).join('\n')}` : ''}

Strict Quality Rules:
1. NO simple sample data, textbook one-liners, or numeric-only variations of the same problem template. Vary the underlying reasoning pattern and real-world scenario.
2. Provide EXACTLY 4 DISTINCT, plausible distractor options (never duplicate an option).
3. Double-check every math/code/logic answer rigorously before writing the JSON so answer_index (strict integer 0, 1, 2, or 3) is 100% mathematically and factually correct.
4. "explanation" must be at least 30 characters and follow this concise structure: "Steps: <clear step-by-step derivation> | Shortcut: <fastest exam trick or elimination rule> | Common Mistake: <why the top wrong option traps students>".
5. "category" must be one of: "quant", "reasoning", "grammar", "vocab", "corporate", "core".
6. "tag" must be short and specific (e.g., "Profit & Loss · Trap", "Seating · Linear", "SQL · Indexing", "Modifiers").

Return ONLY a valid JSON array with ${count} objects, each matching:
[
  {
    "id": "ai-${dayKey}-${category}-p${difficulty}-${nonce}-1",
    "category": "quant",
    "tag": "Short Topic Label",
    "prompt": "Clear, complete question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer_index": 0,
    "explanation": "Steps: ... | Shortcut: ... | Common Mistake: ..."
  }
]`

    const modelCandidates = [
      ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.6-flash',
      'gemini-3.1-flash-lite',
    ]

    let data = null
    let model = modelCandidates[0]
    let lastStatus = 502
    let lastErr = ''
    let timedOut = false

    for (let i = 0; i < modelCandidates.length; i++) {
      const candidate = modelCandidates[i]
      model = candidate
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent?key=${encodeURIComponent(apiKey)}`

      try {
        const geminiRes = await fetchWithTimeout(
          endpoint,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.85,
                topP: 0.95,
                responseMimeType: 'application/json',
              },
            }),
          },
          REQUEST_TIMEOUT_MS
        )

        if (geminiRes.ok) {
          data = await geminiRes.json()
          break
        }

        lastStatus = geminiRes.status
        lastErr = (await geminiRes.text()).slice(0, 240)
        // Retry next candidate on model-not-found / rate limit / transient server error
        if ([404, 429, 500, 502, 503, 504].includes(geminiRes.status)) {
          if (i < modelCandidates.length - 1) await sleep(250 * (i + 1))
          continue
        }
        break
      } catch (err) {
        if (err && err.name === 'AbortError') {
          timedOut = true
          lastStatus = 504
          lastErr = 'Gemini API request timed out'
        } else {
          lastStatus = 502
          lastErr = 'Network error contacting Gemini API'
        }
        if (i < modelCandidates.length - 1) await sleep(250 * (i + 1))
      }
    }

    if (!data) {
      return res.status(timedOut ? 504 : lastStatus === 429 ? 429 : 502).json({
        error: timedOut
          ? 'Gemini API timed out'
          : lastStatus === 429
          ? 'Gemini API quota limit reached'
          : `Gemini API error (${lastStatus})`,
        retryable: [429, 500, 502, 503, 504].includes(lastStatus),
        fallback: true,
        detail: lastErr.replace(/key=[^&\s]+/gi, 'key=[REDACTED]'),
      })
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]'
    let parsed
    try {
      parsed = JSON.parse(rawText)
    } catch {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()
      try {
        parsed = JSON.parse(cleaned)
      } catch {
        return res.status(502).json({
          error: 'Model returned malformed JSON',
          retryable: true,
          fallback: true,
        })
      }
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(502).json({
        error: 'Model returned empty question set',
        retryable: true,
        fallback: true,
      })
    }

    const { accepted, rejectedInvalid, rejectedDuplicate } = validateAndDedupeQuestions(
      parsed,
      avoid,
      category,
      difficulty,
      dayKey,
      nonce,
      phase.name
    )

    if (accepted.length === 0) {
      return res.status(502).json({
        error: 'All generated questions failed validation or were duplicates',
        rejectedInvalid,
        rejectedDuplicate,
        retryable: true,
        fallback: true,
      })
    }

    return res.status(200).json({
      questions: accepted,
      model,
      phase: phase.name,
      meta: {
        returned: accepted.length,
        rejectedInvalid,
        rejectedDuplicate,
      },
    })
  } catch (err) {
    return res.status(500).json({
      error: 'Unexpected server error',
      retryable: true,
      fallback: true,
    })
  }
}
