import type { CodingTestCase } from '../data/codingProblems'

export interface TestCaseResult {
  id: string
  label: string
  hidden: boolean
  passed: boolean
  expected: any
  actual: any
  error?: string
  runtimeMs: number
}

export interface ExecutionSummary {
  ok: boolean
  passedCount: number
  totalCount: number
  timedOut: boolean
  runtimeError?: string
  totalRuntimeMs: number
  results: TestCaseResult[]
}

const DEFAULT_TIMEOUT_MS = 2500
const MAX_OUTPUT_CHARS = 8192

function safeStringify(val: any): string {
  try {
    const s = JSON.stringify(val)
    if (!s) return String(val)
    return s.length > MAX_OUTPUT_CHARS ? s.slice(0, MAX_OUTPUT_CHARS) + '…' : s
  } catch {
    return '[Unserializable]'
  }
}

export function deepEqual(a: any, b: any): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false
    return a.every((v, i) => deepEqual(v, b[i]))
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    return keysA.every((k) => deepEqual(a[k], b[k]))
  }
  return false
}

/**
 * Executes untrusted student JavaScript inside an isolated Web Worker with:
 * - Zero DOM, localStorage, sessionStorage, cookie, or network APIs
 * - Shadowed globals (fetch, XMLHttpRequest, WebSocket, importScripts)
 * - Strict wall-clock timeout via worker.terminate()
 * - Serialized output length cap (8 KB)
 */
export function runCodeInIsolatedWorker(params: {
  code: string
  functionName: string
  testCases: CodingTestCase[]
  timeoutMs?: number
}): Promise<ExecutionSummary> {
  const { code, functionName, testCases, timeoutMs = DEFAULT_TIMEOUT_MS } = params
  const overallStart = performance.now()

  if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
    return Promise.resolve({
      ok: false,
      passedCount: 0,
      totalCount: testCases.length,
      timedOut: false,
      runtimeError: 'Isolated Web Worker sandbox is unavailable in this browser environment.',
      totalRuntimeMs: 0,
      results: [],
    })
  }

  const workerSource = `
    'use strict';
    const _deepEqual = ${deepEqual.toString()};
    const _safeStr = ${safeStringify.toString()};
    // Disable network & dynamic script loading primitives inside the worker sandbox
    self.fetch = () => { throw new Error('Network access is disabled in the coding sandbox.'); };
    self.XMLHttpRequest = function () { throw new Error('Network access is disabled in the coding sandbox.'); };
    self.WebSocket = function () { throw new Error('Network access is disabled in the coding sandbox.'); };
    self.importScripts = () => { throw new Error('External imports are disabled in the coding sandbox.'); };

    self.onmessage = function (ev) {
      const { code, functionName, testCases } = ev.data;
      let targetFn;
      try {
        const factory = new Function(
          'fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'EventSource', 'navigator', 'indexedDB',
          code + '; return typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;'
        );
        targetFn = factory(undefined, undefined, undefined, undefined, undefined, undefined, undefined);
      } catch (err) {
        self.postMessage({ ok: false, runtimeError: 'Syntax/Compile Error: ' + (err && err.message ? err.message : String(err)), results: [] });
        return;
      }

      if (typeof targetFn !== 'function') {
        self.postMessage({ ok: false, runtimeError: 'Function "' + functionName + '" was not found. Please keep the exact starter function name.', results: [] });
        return;
      }

      const results = [];
      let passedCount = 0;
      for (const tc of testCases) {
        const t0 = performance.now();
        try {
          const clonedInput = JSON.parse(JSON.stringify(tc.input));
          const actual = targetFn.apply(null, clonedInput);
          const runtimeMs = Math.max(0, Math.round(performance.now() - t0));
          const serializedActual = _safeStr(actual);
          const passed = _deepEqual(actual, tc.expected);
          if (passed) passedCount++;
          results.push({
            id: tc.id,
            label: tc.label,
            hidden: !!tc.hidden,
            passed,
            expected: tc.expected,
            actual: serializedActual.length > 400 ? serializedActual.slice(0, 400) + '…' : actual,
            runtimeMs,
          });
        } catch (err) {
          results.push({
            id: tc.id,
            label: tc.label,
            hidden: !!tc.hidden,
            passed: false,
            expected: tc.expected,
            actual: null,
            error: err && err.message ? err.message : String(err),
            runtimeMs: Math.max(0, Math.round(performance.now() - t0)),
          });
        }
      }
      self.postMessage({ ok: true, passedCount, results });
    };
  `

  const blob = new Blob([workerSource], { type: 'application/javascript' })
  const blobUrl = URL.createObjectURL(blob)
  const worker = new Worker(blobUrl)

  return new Promise<ExecutionSummary>((resolve) => {
    let settled = false
    const cleanup = () => {
      if (!settled) settled = true
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(blobUrl)
    }

    const timer = setTimeout(() => {
      cleanup()
      resolve({
        ok: false,
        passedCount: 0,
        totalCount: testCases.length,
        timedOut: true,
        runtimeError: `Execution timed out after ${timeoutMs}ms (possible infinite loop or excessive complexity).`,
        totalRuntimeMs: timeoutMs,
        results: [],
      })
    }, timeoutMs)

    worker.onmessage = (e) => {
      const data = e.data || {}
      const totalRuntimeMs = Math.max(0, Math.round(performance.now() - overallStart))
      cleanup()
      resolve({
        ok: Boolean(data.ok),
        passedCount: Number(data.passedCount || 0),
        totalCount: testCases.length,
        timedOut: false,
        runtimeError: data.runtimeError,
        totalRuntimeMs,
        results: Array.isArray(data.results) ? data.results : [],
      })
    }

    worker.onerror = (err) => {
      const totalRuntimeMs = Math.max(0, Math.round(performance.now() - overallStart))
      cleanup()
      resolve({
        ok: false,
        passedCount: 0,
        totalCount: testCases.length,
        timedOut: false,
        runtimeError: err.message || 'Isolated worker crashed during execution.',
        totalRuntimeMs,
        results: [],
      })
    }

    worker.postMessage({ code, functionName, testCases })
  })
}
