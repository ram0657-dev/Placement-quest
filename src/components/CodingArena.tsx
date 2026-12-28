import React, { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Code2,
  EyeOff,
  Lightbulb,
  Play,
  RotateCcw,
  Shield,
  Terminal,
  XCircle,
} from 'lucide-react'
import { CODING_PROBLEMS } from '../data/codingProblems'
import { runCodeInIsolatedWorker, type ExecutionSummary } from '../lib/codeSandbox'

interface CodingArenaProps {
  solvedIds: string[]
  onMarkSolved: (problemId: string) => void
}

export const CodingArena: React.FC<CodingArenaProps> = ({ solvedIds, onMarkSolved }) => {
  const [selectedId, setSelectedId] = useState<string>(CODING_PROBLEMS[0].id)
  const [codeByProblem, setCodeByProblem] = useState<Record<string, string>>({})
  const [companyFilter, setCompanyFilter] = useState<string>('All')
  const [showHint, setShowHint] = useState(false)
  const [running, setRunning] = useState(false)
  const [summary, setSummary] = useState<ExecutionSummary | null>(null)

  const problem = useMemo(
    () => CODING_PROBLEMS.find((p) => p.id === selectedId) || CODING_PROBLEMS[0],
    [selectedId]
  )

  const filteredProblems = useMemo(() => {
    if (companyFilter === 'All') return CODING_PROBLEMS
    return CODING_PROBLEMS.filter((p) => p.companies.includes(companyFilter))
  }, [companyFilter])

  const currentCode = codeByProblem[problem.id] ?? problem.starterCode

  const handleRun = async (includeHidden: boolean) => {
    setRunning(true)
    setSummary(null)
    const cases = includeHidden ? problem.testCases : problem.testCases.filter((tc) => !tc.hidden)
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

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <Code2 className="w-4 h-4 text-blue-600" />
            Coding Practice Arena
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            JavaScript sandbox running inside an isolated Web Worker (no DOM/network access, 2.5s timeout limit, 8 KB output cap).
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-1 rounded-md border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
            <Shield className="w-3 h-3" /> Isolated Worker
          </span>
          <span className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 tabular-nums">
            {solvedIds.length}/{CODING_PROBLEMS.length} solved
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {/* Problem list */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1">
            {['All', 'TCS', 'Infosys', 'Wipro', 'Deloitte', 'HCLTech'].map((co) => (
              <button
                key={co}
                onClick={() => setCompanyFilter(co)}
                className={`h-6 px-2 rounded text-[10px] font-medium border transition ${
                  companyFilter === co
                    ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                {co}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {filteredProblems.map((p) => {
              const active = p.id === problem.id
              const solved = solvedIds.includes(p.id)
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedId(p.id)
                    setSummary(null)
                    setShowHint(false)
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {p.title}
                    </span>
                    {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono mt-1">
                    <span
                      className={
                        p.difficulty === 'Easy'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : p.difficulty === 'Medium'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {p.difficulty}
                    </span>
                    <span className="text-zinc-400">· {p.topic}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Statement + Editor + Runner */}
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{problem.title}</h3>
                <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                  {problem.targetComplexity} · {problem.companies.join(', ')}
                </div>
              </div>
              <button
                onClick={() => setShowHint((h) => !h)}
                className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1"
              >
                <Lightbulb className="w-3 h-3 text-amber-500" /> {showHint ? 'Hide Hint' : 'Hint'}
              </button>
            </div>

            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">{problem.description}</p>

            {showHint && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                {problem.hint}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {problem.constraints.map((c, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 font-mono text-[10px] text-zinc-600 dark:text-zinc-400"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-zinc-500 inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" /> solution.js · fn `{problem.functionName}`
              </span>
              <button
                onClick={() => setCodeByProblem((prev) => ({ ...prev, [problem.id]: problem.starterCode }))}
                className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <textarea
              value={currentCode}
              onChange={(e) => setCodeByProblem((prev) => ({ ...prev, [problem.id]: e.target.value }))}
              spellCheck={false}
              rows={9}
              onKeyDown={(e) => {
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
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 leading-relaxed"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                disabled={running}
                onClick={() => handleRun(false)}
                className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 hover:border-blue-500/40 disabled:opacity-50"
              >
                <Play className="w-3 h-3" /> {running ? 'Running…' : 'Run Sample Tests'}
              </button>
              <button
                disabled={running}
                onClick={() => handleRun(true)}
                className="h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Submit (All Tests)
              </button>
            </div>
          </div>

          {/* Test results */}
          {summary && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {summary.timedOut
                    ? 'Timed Out'
                    : summary.runtimeError
                    ? 'Execution Error'
                    : `Passed ${summary.passedCount}/${summary.totalCount} test cases`}
                </span>
                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                  {summary.totalRuntimeMs} ms total
                </span>
              </div>

              {summary.runtimeError && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-2.5 font-mono text-[11px] text-rose-700 dark:text-rose-300">
                  {summary.runtimeError}
                </div>
              )}

              <div className="space-y-1.5">
                {summary.results.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-lg border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                      r.passed
                        ? 'border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15'
                        : 'border-rose-500/30 bg-rose-50/40 dark:bg-rose-950/15'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {r.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                      )}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.label}</span>
                      {r.hidden && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                          <EyeOff className="w-3 h-3" /> hidden
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                      {r.error ? (
                        <span className="text-rose-500">{r.error}</span>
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
