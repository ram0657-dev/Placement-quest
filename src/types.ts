export type ViewId =
  | 'overview'
  | 'analytics'
  | 'practice'
  | 'mock_exam'
  | 'coding'
  | 'sprint'
  | 'speaking'
  | 'planner'
  | 'roadmap'
  | 'companies'
  | 'trends'
  | 'profile'
  | 'settings'

export type QuestionCategory =
  | 'mixed'
  | 'quant'
  | 'reasoning'
  | 'grammar'
  | 'vocab'
  | 'corporate'
  | 'core'
  | 'missed'

export type DifficultyLevel = 1 | 2 | 3 | 4

export type ErrorType = 'rushed' | 'time_pressure' | 'concept_gap' | 'careless'

export interface Question {
  id: string
  category: Exclude<QuestionCategory, 'mixed' | 'missed'>
  tag: string
  prompt: string
  options: string[]
  answer_index: number
  explanation: string
  difficulty?: DifficultyLevel
  source?: 'ai' | 'bank'
}

export interface QuestionAttempt {
  id: string
  question_id: string
  category: string
  tag: string
  difficulty: DifficultyLevel
  prompt: string
  options: string[]
  answer_index: number
  selected_index: number
  is_correct: boolean
  time_taken_ms: number
  error_type: ErrorType | null
  explanation: string
  day_key: string
  source: 'ai' | 'bank'
  attempted_at: string
}

export interface CompanyPattern {
  slug: string
  name: string
  tier: string
  eligibility: string
  rounds: string
  compensation: string
  key_focus: string[]
  updated_at?: string
}

export interface PlacementTrend {
  id: string
  title: string
  category: string
  summary: string
  source_name: string
  source_url?: string
  metric_label?: string
  metric_value?: string
  updated_at?: string
}

export interface UserProfile {
  id: string
  email: string
  display_name: string
  college: string
  target_drive_date: string
  xp: number
  credits: number
  level: number
  streak: number
  last_active_date: string | null
  workspace_state?: Partial<LocalWorkspaceState> | null
  isDemo?: boolean
}

export interface CategoryStat {
  a: number
  c: number
}

export interface SpeakEntry {
  date: string
  topic: string
  words: number
  fillers: number
  contractions: number
  score: string
}

export interface RoadmapTask {
  id: string
  phase: string
  title: string
  detail: string
  done: boolean
}

export interface DailyState {
  date: string
  aptCount: number
  commCount: number
  speakCount: number
  coreCount: number
  claimed: string[]
}

export interface LocalWorkspaceState {
  xp: number
  credits: number
  streak: number
  lastActiveDay: string
  totalAns: number
  totalCorrect: number
  bestCombo: number
  sprintBest: number
  dailyGoal: number
  reminderTime: string
  reminderEnabled: boolean
  sound: boolean
  activity: Record<string, number>
  catStats: Record<Exclude<QuestionCategory, 'mixed' | 'missed'>, CategoryStat>
  missedIds: string[]
  attemptedAt: Record<string, number>
  unlockedPhases?: DifficultyLevel[]
  roadmapDone: string[]
  speakLog: SpeakEntry[]
  badges: string[]
  daily: DailyState
}
