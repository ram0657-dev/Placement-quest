import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  EyeOff,
  FlaskConical,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Shield,
  Terminal,
  XCircle,
} from 'lucide-react'
import { CODING_PROBLEMS, type MultiLangSolution } from '../data/codingProblems'
import { runCodeInIsolatedWorker, type ExecutionSummary } from '../lib/codeSandbox'

interface CodingArenaProps {
  solvedIds: string[]
  onMarkSolved: (problemId: string) => void
}

type LangKey = keyof MultiLangSolution
const STORAGE_KEY = 'pq_coding_drafts_v1'
const LANG_META: { key: LangKey; label: string }[] = [
  { key: 'javascript', label: 'JavaScript' },
  { key: 'python', label: 'Python' },
  { key: 'java', label: 'Java' },
  { key: 'cpp', label: 'C++' },
]

function loadDrafts(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export const CodingArena: React.FC<CodingArenaProps> = ({ solvedIds, onMarkSolved }) => {
  const [selectedId, setSelectedId] = useState<string>(CODING_PROBLEMS[0].id)
  const [codeByProblem, setCodeByProblem] = useState<Record<string, string>>(() => loadDrafts())
  const [companyFilter, setCompanyFilter] = useState<string>('All')
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'problem' | 'solution'>('problem')
  const [solutionLang, setSolutionLang] = useState<LangKey>('javascript')
  const [copiedLang, setCopiedLang] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [showCustomTest, setShowCustomTest] = useState(false)
  const [customArgsRaw, setCustomArgsRaw] = useState<string>(() =>
    JSON.stringify(CODING_PROBLEMS[0].testCases[0].input)
  )
  const [customExpectedRaw, setCustomExpectedRaw] = useState<string>('')
  const [customError, setCustomError] = useState<string | null>(null)
  const [customResult, setCustomResult] = useState<{
    actual: any
    runtimeMs: number
    passed?: boolean
    expected?: any
    error?: string
  } | null>(null)
  const [running, setRunning] = useState(false)
  const [summary, setSummary] = useState<ExecutionSummary | null>(null)

  const gutterRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(codeByProblem))
    } catch {
      // Ignore storage quota errors
    }
  }, [codeByProblem])

  const problem = useMemo(
    () => CODING_PROBLEMS.find((p) => p.id === selectedId) || CODING_PROBLEMS[0],
    [selectedId]
  )

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return CODING_PROBLEMS.filter((p) => {
      if (companyFilter !== 'All' && !p.companies.includes(companyFilter)) return false
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false
      if (q && !`${p.title} ${p.topic} ${p.companies.join(' ')}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [companyFilter, difficultyFilter, searchQuery])

  const currentCode = codeByProblem[problem.id] ?? problem.starterCode
  const lineCount = Math.max(9, currentCode.split('\n').length)
  const solvedPct = Math.round((solvedIds.length / CODING_PROBLEMS.length) * 100)
  const sampleCases = useMemo(
    () => problem.testCases.filter((tc) => !tc.hidden),
    [problem]
  )

  const selectProblem = (id: string) => {
    const target = CODING_PROBLEMS.find((p) => p.id === id)
    if (!target) return
    setSelectedId(id)
    setSummary(null)
    setShowHint(false)
    setActiveTab('problem')
    setCustomResult(null)
    setCustomError(null)
    setCustomArgsRaw(JSON.stringify(target.testCases[0].input))
    setCustomExpectedRaw('')
  }

  const handleRun = async (includeHidden: boolean) => {
    setRunning(true)
    setSummary(null)
    setCustomResult(null)
    setCustomError(null)
    const cases = includeHidden ? problem.testCases : sampleCases
    const result = await runCodeInIsolatedWorker({
      code: currentCode,
      functionName: problem.functionName,
      testCases: cases,
      timeoutMs: 2500,
    })
    setSummary(result)
    setRunning(false)
    if (includeHidden && result.ok && result.passedCount === result.totalCount && result.totalCount > 0) {
      onMarkSolved(problem.id)
    }
  }

  const handleRunCustom = async () => {
    setCustomError(null)
    setCustomResult(null)
    let parsedArgs: any
    try {
      parsedArgs = JSON.parse(customArgsRaw)
    } catch {
      setCustomError('Arguments must be valid JSON array, e.g. [[2, 7, 11, 15], 9]')
      return
    }
    if (!Array.isArray(parsedArgs)) {
      setCustomError('Wrap arguments inside a JSON array, e.g. [[2, 7, 11, 15], 9]')
      return
    }

    let hasExpected = false
    let parsedExpected: any = undefined
    if (customExpectedRaw.trim().length > 0) {
      try {
        parsedExpected = JSON.parse(customExpectedRaw)
        hasExpected = true
      } catch {
        setCustomError('Expected output must be valid JSON (or leave blank to just inspect output).')
        return
      }
    }

    setRunning(true)
    const result = await runCodeInIsolatedWorker({
      code: currentCode,
      functionName: problem.functionName,
      testCases: [
        {
          id: 'custom-1',
          label: 'Custom Test',
          input: parsedArgs,
          expected: hasExpected ? parsedExpected : null,
        },
      ],
      timeoutMs: 2500,
    })
    setRunning(false)

    if (!result.ok || result.runtimeError) {
      setCustomResult({
        actual: null,
        runtimeMs: result.totalRuntimeMs,
        error: result.runtimeError || 'Execution failed.',
      })
      return
    }

    const first = result.results[0]
    setCustomResult({
      actual: first?.actual,
      runtimeMs: first?.runtimeMs ?? result.totalRuntimeMs,
      passed: hasExpected ? first?.passed : undefined,
      expected: hasExpected ? parsedExpected : undefined,
      error: first?.error,
    })
  }

  const handleCopySolution = async () => {
    try {
      await navigator.clipboard.writeText(problem.solutions[solutionLang])
      setCopiedLang(true)
      setTimeout(() => setCopiedLang(false), 1500)
    } catch {
      setCopiedLang(false)
    }
  }

  return (
    <div className="space-y-4 w-full min-w-0 overflow-x-hidden">
      {/* Header banner */}
      <div className="rounded-none border border-line bg-surface-secondary p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink-primary flex items-center gap-2">
            <Code2 className="w-4 h-4 text-brand shrink-0" />
            Coding Practice Arena
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5 max-w-2xl">
            {CODING_PROBLEMS.length} placement-style problems with step-by-step approaches, Python/Java/C++/JS solutions, custom test cases, and an isolated JavaScript Web Worker runner.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono shrink-0">
          <span className="px-2 py-1 rounded-none border border-status-success/50 bg-status-success/15 text-status-success inline-flex items-center gap-1 whitespace-nowrap">
            <Shield className="w-3 h-3" /> Isolated Worker
          </span>
          <span className="px-2 py-1 rounded-none border border-line bg-surface-elevated text-ink-primary tabular-nums whitespace-nowrap">
            {solvedIds.length}/{CODING_PROBLEMS.length} solved ({solvedPct}%)
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4 items-start min-w-0">
        {/* Problem list sidebar */}
        <div className="lg:col-span-4 min-w-0 rounded-none border border-line bg-surface-secondary p-3.5 space-y-3">
          {/* Progress bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-ink-secondary">
              <span>PROGRESS</span>
              <span className="tabular-nums text-ink-primary">{solvedIds.length} / {CODING_PROBLEMS.length}</span>
            </div>
            <div className="h-1.5 w-full bg-surface-elevated border border-line overflow-hidden">
              <div
                className="h-full bg-brand transition-all duration-300"
                style={{ width: `${solvedPct}%` }}
              />
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-secondary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problem or topic..."
              aria-label="Search coding problems"
              className="w-full h-8 pl-8 pr-2.5 rounded-none border border-line bg-surface-elevated text-xs text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          {/* Company filter */}
          <div className="flex flex-wrap gap-1">
            {['All', 'TCS', 'Infosys', 'Wipro', 'Deloitte', 'HCLTech'].map((co) => (
              <button
                key={co}
                onClick={() => setCompanyFilter(co)}
                className={`h-6 px-2 rounded-none text-[10px] font-medium border transition ${
                  companyFilter === co
                    ? 'bg-brand-muted text-ink-primary border-brand'
                    : 'border-line text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                }`}
              >
                {co}
              </button>
            ))}
          </div>

          {/* Difficulty filter */}
          <div className="flex flex-wrap gap-1 border-t border-line pt-2.5">
            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`h-6 px-2 rounded-none text-[10px] font-mono border transition ${
                  difficultyFilter === diff
                    ? 'bg-surface-elevated text-ink-primary border-line font-semibold'
                    : 'border-transparent text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          {/* Problem list */}
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-0.5">
            {filteredProblems.length === 0 ? (
              <div className="p-4 border border-line bg-surface-elevated text-center text-xs text-ink-secondary">
                No problems match your filters.
              </div>
            ) : (
              filteredProblems.map((p) => {
                const active = p.id === problem.id
                const solved = solvedIds.includes(p.id)
                return (
                  <button
                    key={p.id}
                    onClick={() => selectProblem(p.id)}
                    className={`w-full text-left p-2.5 rounded-none border transition ${
                      active
                        ? 'border-brand/60 bg-brand-muted shadow-[inset_3px_0_0_var(--accent-primary)]'
                        : 'border-line bg-surface-main hover:bg-surface-hover'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-ink-primary leading-snug break-words">
                        {p.title}
                      </span>
                      {solved && <CheckCircle2 className="w-3.5 h-3.5 text-status-success shrink-0 mt-0.5" />}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono mt-1">
                      <span
                        className={
                          p.difficulty === 'Easy'
                            ? 'text-status-success'
                            : p.difficulty === 'Medium'
                            ? 'text-status-warning'
                            : 'text-status-error'
                        }
                      >
                        {p.difficulty}
                      </span>
                      <span className="text-ink-secondary truncate">· {p.topic}</span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right workspace */}
        <div className="lg:col-span-8 min-w-0 space-y-3">
          {/* Statement / Solution card */}
          <div className="rounded-none border border-line bg-surface-secondary overflow-hidden">
            {/* Tabs header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 bg-surface-elevated">
              <div className="flex items-center">
                <button
                  onClick={() => setActiveTab('problem')}
                  className={`h-10 px-3 text-xs font-medium border-b-2 transition inline-flex items-center gap-1.5 ${
                    activeTab === 'problem'
                      ? 'border-brand text-ink-primary'
                      : 'border-transparent text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" /> Problem
                </button>
                <button
                  onClick={() => setActiveTab('solution')}
                  className={`h-10 px-3 text-xs font-medium border-b-2 transition inline-flex items-center gap-1.5 ${
                    activeTab === 'solution'
                      ? 'border-brand text-ink-primary'
                      : 'border-transparent text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Approach & Solutions
                </button>
              </div>
              <span className="text-[10px] font-mono text-ink-secondary py-1">
                {problem.targetComplexity}
              </span>
            </div>

            {activeTab === 'problem' ? (
              <div className="p-4 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-ink-primary break-words">{problem.title}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-ink-secondary mt-1">
                      <span
                        className={
                          problem.difficulty === 'Easy'
                            ? 'text-status-success font-semibold'
                            : problem.difficulty === 'Medium'
                            ? 'text-status-warning font-semibold'
                            : 'text-status-error font-semibold'
                        }
                      >
                        {problem.difficulty}
                      </span>
                      <span>·</span>
                      <span>{problem.topic}</span>
                      <span>·</span>
                      <span>{problem.companies.join(', ')}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowHint((h) => !h)}
                    className="h-7 px-2.5 rounded-none border border-line bg-surface-elevated hover:bg-surface-hover text-[11px] text-ink-primary inline-flex items-center gap-1 shrink-0"
                  >
                    <Lightbulb className="w-3 h-3 text-status-warning" /> {showHint ? 'Hide Hint' : 'Hint'}
                  </button>
                </div>

                <p className="text-xs text-ink-primary leading-relaxed break-words">{problem.description}</p>

                {showHint && (
                  <div className="rounded-none border border-status-warning/50 bg-status-warning/15 px-3 py-2 text-[11px] text-status-warning">
                    {problem.hint}
                  </div>
                )}

                {/* Sample Examples */}
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {sampleCases.map((tc) => (
                    <div
                      key={tc.id}
                      className="rounded-none border border-line bg-surface-elevated p-2.5 space-y-1 min-w-0"
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
                        {tc.label}
                      </div>
                      <div className="text-[11px] font-mono text-ink-primary break-all">
                        <span className="text-ink-secondary">in: </span>
                        {JSON.stringify(tc.input)}
                      </div>
                      <div className="text-[11px] font-mono text-brand break-all">
                        <span className="text-ink-secondary">out: </span>
                        {JSON.stringify(tc.expected)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Constraints */}
                <div className="flex flex-wrap gap-1.5">
                  {problem.constraints.map((c, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-none border border-line bg-surface-elevated font-mono text-[10px] text-ink-secondary break-words"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-ink-secondary">
                    Step-by-Step Optimal Approach
                  </div>
                  <ol className="space-y-1.5 text-xs text-ink-primary list-decimal list-inside">
                    {problem.approachSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="border-t border-line pt-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {LANG_META.map((lang) => (
                        <button
                          key={lang.key}
                          onClick={() => setSolutionLang(lang.key)}
                          className={`h-7 px-2.5 rounded-none text-[11px] font-mono border transition ${
                            solutionLang === lang.key
                              ? 'bg-brand-muted text-ink-primary border-brand'
                              : 'border-line text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {solutionLang === 'javascript' && (
                        <button
                          onClick={() => {
                            setCodeByProblem((prev) => ({
                              ...prev,
                              [problem.id]: problem.solutions.javascript,
                            }))
                          }}
                          className="h-7 px-2.5 rounded-none border border-brand/60 bg-brand-muted text-[11px] font-medium text-ink-primary hover:bg-brand hover:text-brand-contrast transition"
                        >
                          Load into Editor
                        </button>
                      )}
                      <button
                        onClick={handleCopySolution}
                        className="h-7 px-2.5 rounded-none border border-line bg-surface-elevated hover:bg-surface-hover text-[11px] text-ink-primary inline-flex items-center gap-1"
                      >
                        {copiedLang ? (
                          <>
                            <Check className="w-3 h-3 text-status-success" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <pre className="w-full overflow-x-auto rounded-none border border-line bg-surface-main p-3.5 font-mono text-[11px] leading-relaxed text-ink-primary">
                    <code>{problem.solutions[solutionLang]}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Code Editor */}
          <div className="rounded-none border border-line bg-surface-secondary p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-ink-secondary inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-brand" /> solution.js · fn{' '}
                <code className="text-ink-primary">{problem.functionName}</code>
              </span>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-[10px] font-mono text-ink-secondary">
                  Ctrl+Enter to run · Auto-saved
                </span>
                <button
                  onClick={() =>
                    setCodeByProblem((prev) => ({ ...prev, [problem.id]: problem.starterCode }))
                  }
                  className="text-[11px] text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            {/* Line-numbered editor */}
            <div className="flex border border-line bg-surface-main focus-within:ring-2 focus-within:ring-brand/40 overflow-hidden">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="select-none shrink-0 w-10 py-3 pr-2 text-right font-mono text-[11px] leading-[1.6] text-ink-secondary bg-surface-elevated border-r border-line overflow-hidden"
                style={{ maxHeight: 280 }}
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={currentCode}
                onChange={(e) =>
                  setCodeByProblem((prev) => ({ ...prev, [problem.id]: e.target.value }))
                }
                onScroll={(e) => {
                  if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop
                }}
                spellCheck={false}
                aria-label="JavaScript solution editor"
                rows={Math.min(14, Math.max(9, currentCode.split('\n').length))}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault()
                    if (!running) handleRun(false)
                    return
                  }
                  if (e.key === 'Tab') {
                    e.preventDefault()
                    const el = e.currentTarget
                    const start = el.selectionStart
                    const end = el.selectionEnd
                    const next = currentCode.slice(0, start) + '  ' + currentCode.slice(end)
                    setCodeByProblem((prev) => ({ ...prev, [problem.id]: next }))
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 2
                    })
                  }
                }}
                className="flex-1 min-w-0 bg-transparent p-3 font-mono text-xs text-ink-primary focus:outline-none leading-[1.6] resize-y overflow-x-auto"
                style={{ maxHeight: 280 }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={running}
                  onClick={() => handleRun(false)}
                  className="h-8 px-3 rounded-none border border-line bg-surface-elevated hover:bg-surface-hover text-xs font-medium text-ink-primary inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Play className="w-3 h-3" /> {running ? 'Running…' : 'Run Sample Tests'}
                </button>
                <button
                  disabled={running}
                  onClick={() => handleRun(true)}
                  className="h-8 px-3.5 rounded-none bg-brand hover:opacity-90 text-brand-contrast text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit (All Tests)
                </button>
              </div>
              <button
                onClick={() => setShowCustomTest((v) => !v)}
                className={`h-8 px-2.5 rounded-none border text-[11px] font-mono inline-flex items-center gap-1.5 transition ${
                  showCustomTest
                    ? 'border-brand bg-brand-muted text-ink-primary'
                    : 'border-line text-ink-secondary hover:bg-surface-hover hover:text-ink-primary'
                }`}
              >
                <FlaskConical className="w-3 h-3" /> Custom Test
              </button>
            </div>

            {/* Custom test panel */}
            {showCustomTest && (
              <div className="border-t border-line pt-3 space-y-2.5">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
                      Arguments (JSON array)
                    </label>
                    <input
                      type="text"
                      value={customArgsRaw}
                      onChange={(e) => setCustomArgsRaw(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-none border border-line bg-surface-main font-mono text-[11px] text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
                      Expected JSON (optional)
                    </label>
                    <input
                      type="text"
                      value={customExpectedRaw}
                      onChange={(e) => setCustomExpectedRaw(e.target.value)}
                      placeholder="Leave blank to just print output"
                      className="w-full h-8 px-2.5 rounded-none border border-line bg-surface-main font-mono text-[11px] text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </div>
                </div>
                {customError && (
                  <div className="text-[11px] font-mono text-status-error">{customError}</div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    disabled={running}
                    onClick={handleRunCustom}
                    className="h-7 px-3 rounded-none border border-line bg-surface-elevated hover:bg-surface-hover text-[11px] font-medium text-ink-primary inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" /> Run Custom Input
                  </button>
                  {customResult && (
                    <span className="text-[11px] font-mono text-ink-secondary tabular-nums">
                      {customResult.runtimeMs} ms
                    </span>
                  )}
                </div>
                {customResult && (
                  <div
                    className={`rounded-none border p-2.5 font-mono text-[11px] break-all ${
                      customResult.error
                        ? 'border-status-error/50 bg-status-error/15 text-status-error'
                        : customResult.passed === true
                        ? 'border-status-success/50 bg-status-success/15 text-status-success'
                        : customResult.passed === false
                        ? 'border-status-error/50 bg-status-error/15 text-status-error'
                        : 'border-line bg-surface-elevated text-ink-primary'
                    }`}
                  >
                    {customResult.error ? (
                      customResult.error
                    ) : customResult.passed === true ? (
                      <>Passed · output: {JSON.stringify(customResult.actual)}</>
                    ) : customResult.passed === false ? (
                      <>
                        Failed · got {JSON.stringify(customResult.actual)} · expected{' '}
                        {JSON.stringify(customResult.expected)}
                      </>
                    ) : (
                      <>Output: {JSON.stringify(customResult.actual)}</>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Test results */}
          {summary && (
            <div className="rounded-none border border-line bg-surface-secondary p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink-primary">
                  {summary.timedOut
                    ? 'Timed Out'
                    : summary.runtimeError
                    ? 'Execution Error'
                    : `Passed ${summary.passedCount}/${summary.totalCount} test cases`}
                </span>
                <span className="font-mono text-[10px] text-ink-secondary tabular-nums">
                  {summary.totalRuntimeMs} ms total
                </span>
              </div>

              {summary.runtimeError && (
                <div className="rounded-none border border-status-error/50 bg-status-error/15 p-2.5 font-mono text-[11px] text-status-error break-words">
                  {summary.runtimeError}
                </div>
              )}

              <div className="space-y-1.5">
                {summary.results.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-none border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                      r.passed
                        ? 'border-status-success/50 bg-status-success/15'
                        : 'border-status-error/50 bg-status-error/15'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {r.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-status-success shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-status-error shrink-0" />
                      )}
                      <span className="font-medium text-ink-primary truncate">{r.label}</span>
                      {r.hidden && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-ink-secondary shrink-0">
                          <EyeOff className="w-3 h-3" /> hidden
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-ink-secondary tabular-nums break-all">
                      {r.error ? (
                        <span className="text-status-error">{r.error}</span>
                      ) : !r.passed && !r.hidden ? (
                        <span>
                          got {JSON.stringify(r.actual)} · expected {JSON.stringify(r.expected)}
                        </span>
                      ) : (
                        <span>{r.runtimeMs} ms</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
