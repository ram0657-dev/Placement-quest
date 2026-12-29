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
      <div className="rounded-none border border-line bg-surface-secondary p-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink-primary flex items-center gap-2">
            <Code2 className="w-4 h-4 text-brand" />
 Coding Practice Arena
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
 JavaScript sandbox running inside an isolated Web Worker (no DOM/network access, 2.5s timeout limit, 8 KB output cap).
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-1 rounded-none border border-status-success/50 bg-status-success/15 text-status-success dark:text-status-success inline-flex items-center gap-1">
            <Shield className="w-3 h-3" /> Isolated Worker
          </span>
          <span className="px-2 py-1 rounded-none border border-line text-ink-secondary tabular-nums">
            {solvedIds.length}/{CODING_PROBLEMS.length} solved
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {/* Problem list */}
        <div className="lg:col-span-4 rounded-none border border-line bg-surface-secondary p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1">
            {['All', 'TCS', 'Infosys', 'Wipro', 'Deloitte', 'HCLTech'].map((co) => (
              <button
 key={co}
 onClick={() => setCompanyFilter(co)}
 className={`h-6 px-2 rounded text-[10px] font-medium border transition ${
 companyFilter === co
                    ? 'bg-surface-elevated dark:bg-surface-elevated text-white dark:text-ink-primary border-line dark:border-line'
                    : 'border-line text-ink-secondary'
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
 className={`w-full text-left p-2.5 rounded-none border transition ${
 active
                      ? 'border-brand/50 bg-brand-muted '
                      : 'border-line hover:border-line dark:hover:border-line'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-primary truncate">
                      {p.title}
                    </span>
                    {solved && <CheckCircle2 className="w-3.5 h-3.5 text-status-success shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono mt-1">
                    <span
 className={
 p.difficulty === 'Easy'
                          ? 'text-status-success dark:text-status-success'
                          : p.difficulty === 'Medium'
                          ? 'text-status-warning dark:text-status-warning'
                          : 'text-status-error dark:text-status-error'
                      }
                    >
                      {p.difficulty}
                    </span>
                    <span className="text-ink-secondary">· {p.topic}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Statement + Editor + Runner */}
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-none border border-line bg-surface-secondary p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">{problem.title}</h3>
                <div className="text-[10px] font-mono text-ink-secondary mt-0.5">
                  {problem.targetComplexity} · {problem.companies.join(', ')}
                </div>
              </div>
              <button
 onClick={() => setShowHint((h) => !h)}
 className="h-7 px-2.5 rounded-none border border-line text-[11px] text-ink-secondary dark:text-ink-secondary inline-flex items-center gap-1"
              >
                <Lightbulb className="w-3 h-3 text-status-warning" /> {showHint ? 'Hide Hint' : 'Hint'}
              </button>
            </div>

            <p className="text-xs text-ink-primary leading-relaxed">{problem.description}</p>

            {showHint && (
              <div className="rounded-none border border-status-warning/50 bg-status-warning/15 px-3 py-2 text-[11px] text-status-warning dark:text-status-warning">
                {problem.hint}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {problem.constraints.map((c, idx) => (
                <span
 key={idx}
 className="px-2 py-0.5 rounded bg-surface-elevated font-mono text-[10px] text-ink-secondary"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-none border border-line bg-surface-secondary p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-ink-secondary inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" /> solution.js · fn `{problem.functionName}`
              </span>
              <button
 onClick={() => setCodeByProblem((prev) => ({ ...prev, [problem.id]: problem.starterCode }))}
 className="text-[11px] text-ink-secondary hover:text-ink-primary dark:hover:text-ink-primary inline-flex items-center gap-1"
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
 className="w-full rounded-none border border-line bg-surface-elevated p-3 font-mono text-xs text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand/40 leading-relaxed"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
 disabled={running}
 onClick={() => handleRun(false)}
 className="h-8 px-3 rounded-none border border-line text-xs font-medium text-ink-primary inline-flex items-center gap-1.5 hover:border-brand/50 disabled:opacity-50"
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
                <div className="rounded-none border border-status-error/50 bg-status-error/15 p-2.5 font-mono text-[11px] text-status-error dark:text-status-error">
                  {summary.runtimeError}
                </div>
              )}

              <div className="space-y-1.5">
                {summary.results.map((r) => (
                  <div
 key={r.id}
 className={`rounded-none border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
 r.passed
                        ? 'border-status-success/50 bg-status-success/15 '
                        : 'border-status-error/50 bg-status-error/15 '
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {r.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-status-success" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-status-error" />
                      )}
                      <span className="font-medium text-ink-primary">{r.label}</span>
                      {r.hidden && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-ink-secondary">
                          <EyeOff className="w-3 h-3" /> hidden
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-ink-secondary tabular-nums">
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
