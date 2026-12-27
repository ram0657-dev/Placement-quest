// Vercel Serverless Function: POST /api/generate-questions
// Uses Google Gemini API (Free Tier) with server-side GEMINI_API_KEY
// Generates unique, non-trivial, phase-calibrated placement questions per user & day.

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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY not configured on server',
      configured: false,
    })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {})
    const category = CATEGORY_GUIDE[body.category] ? body.category : 'mixed'
    const difficulty = [1, 2, 3, 4].includes(Number(body.difficulty)) ? Number(body.difficulty) : 2
    const count = Math.min(10, Math.max(3, Number(body.count) || 8))
    const dayKey = String(body.dayKey || new Date().toISOString().slice(0, 10))
    const userSeed = String(body.userSeed || 'guest').slice(0, 16)
    const weakTags = Array.isArray(body.weakTags) ? body.weakTags.slice(0, 5).map(String) : []
    const avoid = Array.isArray(body.existingPrompts) ? body.existingPrompts.slice(0, 10).map((s) => String(s).slice(0, 90)) : []

    const company = body.company && body.company.name ? {
      slug: String(body.company.slug || 'company').slice(0, 32),
      name: String(body.company.name).slice(0, 60),
      focus: Array.isArray(body.company.focus) ? body.company.focus.slice(0, 5).map(String) : [],
      rounds: String(body.company.rounds || '').slice(0, 260),
    } : null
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
${avoid.length > 0 ? `- Do NOT repeat or closely paraphrase these recent questions:\n${avoid.map((a) => `  * ${a}`).join('\n')}` : ''}

Strict Quality Rules:
1. NO simple sample data or textbook one-liners. Every question must sharpen critical thinking, speed, and accuracy.
2. Distractor options must be plausible mistakes (e.g., sign error, forgotten constraint, partial step, subtle grammar trap).
3. Double-check every math/code/logic answer rigorously before writing the JSON so answer_index is 100% mathematically and factually correct.
4. "explanation" must be concise yet thorough: state the core rule/trick, show the step-by-step derivation to the correct answer, and briefly note the trap behind the most common wrong option.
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
    "explanation": "Step-by-step reasoning + why common distractor fails."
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

    for (const candidate of modelCandidates) {
      model = candidate
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidate}:generateContent?key=${encodeURIComponent(apiKey)}`
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            topP: 0.95,
            responseMimeType: 'application/json',
          },
        }),
      })

      if (geminiRes.ok) {
        data = await geminiRes.json()
        break
      }

      lastStatus = geminiRes.status
      lastErr = (await geminiRes.text()).slice(0, 300)
      // Retry next candidate only on model-not-found / overloaded / quota errors
      if (![404, 429, 503].includes(geminiRes.status)) break
    }

    if (!data) {
      return res.status(502).json({
        error: `Gemini API error (${lastStatus})`,
        detail: lastErr,
      })
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]'
    let parsed
    try {
      parsed = JSON.parse(rawText)
    } catch {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()
      parsed = JSON.parse(cleaned)
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(502).json({ error: 'Model returned empty question set' })
    }

    const validCats = new Set(['quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core'])
    const questions = parsed
      .filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length === 4)
      .map((q, i) => ({
        id: String(q.id || `ai-${dayKey}-${category}-p${difficulty}-${nonce}-${i + 1}`),
        category: validCats.has(q.category) ? q.category : (category === 'mixed' ? 'quant' : category),
        tag: String(q.tag || phase.name),
        prompt: String(q.prompt),
        options: q.options.map((o) => String(o)),
        answer_index: Math.min(3, Math.max(0, Number(q.answer_index) || 0)),
        explanation: String(q.explanation || 'Review the step-by-step rule for this concept.'),
        difficulty,
        source: 'ai',
      }))

    return res.status(200).json({ questions, model, phase: phase.name })
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected server error' })
  }
}
