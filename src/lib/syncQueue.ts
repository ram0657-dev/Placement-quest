import type { CompanyPattern, DifficultyLevel, Question, QuestionCategory } from '../types'

const PENDING_WRITES_KEY = 'pq_pending_writes_v1'
const ACTIVE_SESSION_KEY = 'pq_active_session_v1'
const MAX_QUEUE_SIZE = 200

export type PendingWrite =
  | {
      id: string
      table: 'question_attempts'
      userId: string
      payload: Record<string, any>
      createdAt: number
    }
  | {
      id: string
      table: 'user_progress'
      userId: string
      payload: Record<string, any>
      createdAt: number
    }

export function loadPendingWrites(): PendingWrite[] {
  try {
    const raw = localStorage.getItem(PENDING_WRITES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function savePendingWrites(items: PendingWrite[]): void {
  try {
    localStorage.setItem(PENDING_WRITES_KEY, JSON.stringify(items.slice(-MAX_QUEUE_SIZE)))
  } catch {}
}

export function enqueueWrite(item: PendingWrite): void {
  const existing = loadPendingWrites()
  if (existing.some((x) => x.id === item.id)) return
  savePendingWrites([...existing, item])
}

export function removePendingWrite(id: string): void {
  const next = loadPendingWrites().filter((x) => x.id !== id)
  savePendingWrites(next)
}

export interface ActiveSessionSnapshot {
  userId: string
  dayKey: string
  category: QuestionCategory
  qIdx: number
  difficulty: DifficultyLevel
  timedMode: boolean
  timedSec: number
  timedList: Question[]
  activeCompanyDrill: CompanyPattern | null
  companyDrillQs: Question[]
  sessionQs: Question[]
  sessionAns: { answered: number; correct: number; wrongIds: string[] }
  savedAt: number
}

export function saveActiveSession(snapshot: ActiveSessionSnapshot): void {
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(snapshot))
  } catch {}
}

export function loadActiveSession(userId: string, dayKey: string): ActiveSessionSnapshot | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ActiveSessionSnapshot
    if (!parsed || parsed.userId !== userId || parsed.dayKey !== dayKey) return null
    return parsed
  } catch {
    return null
  }
}

export function clearActiveSession(): void {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY)
  } catch {}
}
