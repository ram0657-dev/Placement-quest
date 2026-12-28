import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Award,
  Briefcase,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Flame,
  GitBranch,
  Languages,
  Lock,
  LogOut,
  Mail,
  Menu,
  Mic,
  MicOff,
  PenTool,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  User,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'
import { AuthScreen } from './components/AuthScreen'
import { CommandPalette } from './components/CommandPalette'
import { ErrorAnalysis } from './components/ErrorAnalysis'
import { MockExamArena } from './components/MockExamArena'
import { CodingArena } from './components/CodingArena'
import { StudyPlanner } from './components/StudyPlanner'
import { Sidebar } from './components/Sidebar'
import type { MockExamReport } from './data/mockExamPatterns'
import {
  AI_FRESHER_ROLES,
  BADGES,
  calcLevel,
  COMPANY_PATTERNS,
  DEFAULT_ROADMAP,
  HR_PROMPTS,
  JAM_TOPICS,
  PLACEMENT_OFFICER_MSG,
  PLACEMENT_TRENDS,
  QUESTION_BANK,
  SKILL_DEMAND,
  TRACK_CARDS,
} from './data/seed'
import { COMPANY_DRILLS } from './data/companyDrills'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { filterValidUniqueQuestions } from './lib/questionValidator'
import { buildAdaptiveSummary, classifyErrorEvidence } from './lib/learningEngine'
import {
  clearActiveSession,
  enqueueWrite,
  loadActiveSession,
  loadPendingWrites,
  removePendingWrite,
  saveActiveSession,
} from './lib/syncQueue'
import {
  daysUntilDateIST,
  formatDriveMonthYear,
  formatUnlockTime,
  getISTCalendarKey as todayKey,
  getISTDayKey,
  getISTOffsetCalendarKey,
  getLast5AMIST as getLast5AM,
  msUntilNext5AMIST as msUntilNext5AM,
} from './lib/timeUtils'
import type {
  CompanyPattern,
  DifficultyLevel,
  ErrorType,
  LocalWorkspaceState,
  PlacementTrend,
  Question,
  QuestionAttempt,
  QuestionCategory,
  SpeakEntry,
  UserProfile,
  ViewId,
} from './types'

const STORAGE_KEY = 'pq_v2_full_state'

const PHASE_META: Record<DifficultyLevel, { short: string; label: string; targetSec: number }> = {
  1: { short: 'P1 · Foundation', label: 'Phase 1 · Foundation', targetSec: 45 },
  2: { short: 'P2 · Standard', label: 'Phase 2 · Standard', targetSec: 60 },
  3: { short: 'P3 · Hard', label: 'Phase 3 · Hard', targetSec: 75 },
  4: { short: 'P4 · Elite', label: 'Phase 4 · Elite', targetSec: 90 },
}

function defaultWorkspace(): LocalWorkspaceState {
  return {
    xp: 0,
    credits: 50,
    streak: 0,
    lastActiveDay: '',
    totalAns: 0,
    totalCorrect: 0,
    bestCombo: 0,
    sprintBest: 0,
    dailyGoal: 15,
    reminderTime: '19:30',
    reminderEnabled: true,
    sound: true,
    activity: {},
    catStats: {
      quant: { a: 0, c: 0 },
      reasoning: { a: 0, c: 0 },
      grammar: { a: 0, c: 0 },
      vocab: { a: 0, c: 0 },
      corporate: { a: 0, c: 0 },
      core: { a: 0, c: 0 },
    },
    missedIds: [],
    attemptedAt: {},
    unlockedPhases: [1],
    roadmapDone: [],
    speakLog: [],
    badges: [],
    daily: { date: todayKey(), aptCount: 0, commCount: 0, speakCount: 0, coreCount: 0, claimed: [] },
  }
}

function loadWorkspace(): LocalWorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const base = defaultWorkspace()
    if (!raw) return base
    const p = JSON.parse(raw)
    return {
      ...base,
      ...p,
      attemptedAt: p.attemptedAt || {},
      unlockedPhases:
        Array.isArray(p.unlockedPhases) && p.unlockedPhases.length > 0
          ? (p.unlockedPhases.includes(1) ? p.unlockedPhases : [1, ...p.unlockedPhases])
          : [1],
      catStats: { ...base.catStats, ...(p.catStats || {}) },
      daily: p.daily && p.daily.date === todayKey() ? p.daily : base.daily,
    }
  } catch {
    return defaultWorkspace()
  }
}

// Web Audio SFX helper
function playBeep(enabled: boolean, freq: number, dur: number, vol = 0.05, delay = 0) {
  if (!enabled) return
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'triangle'
    o.frequency.value = freq
    const now = ctx.currentTime + delay
    g.gain.setValueAtTime(vol, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    o.connect(g)
    g.connect(ctx.destination)
    o.start(now)
    o.stop(now + dur + 0.02)
  } catch {}
}

const TRACK_ICONS = {
  quant: Calculator,
  reasoning: GitBranch,
  grammar: PenTool,
  vocab: Languages,
  corporate: Briefcase,
  core: Code2,
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  )
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [pendingProfile, setPendingProfile] = useState<UserProfile | null>(null)
  const [ws, setWs] = useState<LocalWorkspaceState>(() => loadWorkspace())
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [recoveryLoading, setRecoveryLoading] = useState(false)
  const [recoveryMsg, setRecoveryMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const sessionRestoredRef = useRef(false)
  const sessionConfirmedRef = useRef(false)
  const lastSyncEpochRef = useRef(0)

  const [activeView, setActiveView] = useState<ViewId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [mockReports, setMockReports] = useState<MockExamReport[]>(() => {
    try {
      const raw = localStorage.getItem('pq_mock_reports_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [solvedCodingIds, setSolvedCodingIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pq_coding_solved_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [studyHoursPerDay, setStudyHoursPerDay] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('pq_study_hours_v1')
      return raw ? Math.max(1, Math.min(6, Number(raw) || 2.5)) : 2.5
    } catch {
      return 2.5
    }
  })
  const [planDoneIds, setPlanDoneIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pq_planner_done_v1')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState('Not synced yet')
  const [trendsMeta, setTrendsMeta] = useState<{
    source: 'live-db' | 'live-api' | 'cached'
    updatedAt: string | null
    error: string | null
  }>({ source: 'cached', updatedAt: null, error: null })

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2600)
  }, [])

  // Live DB data
  const [companies, setCompanies] = useState<CompanyPattern[]>(COMPANY_PATTERNS)
  const [trends, setTrends] = useState<PlacementTrend[]>(PLACEMENT_TRENDS)
  const [questions, setQuestions] = useState<Question[]>(QUESTION_BANK)

  // Practice Arena
  const [category, setCategory] = useState<QuestionCategory>('mixed')
  const [qIdx, setQIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [heldQ, setHeldQ] = useState<Question | null>(null)
  const [nowTick, setNowTick] = useState<number>(() => Date.now())
  const [combo, setCombo] = useState(0)
  const [timedMode, setTimedMode] = useState(false)
  const [timedSec, setTimedSec] = useState(0)
  const [timedList, setTimedList] = useState<Question[]>([])
  const [reattemptList, setReattemptList] = useState<Question[] | null>(null)
  const [activeCompanyDrill, setActiveCompanyDrill] = useState<CompanyPattern | null>(null)
  const [companyDrillQs, setCompanyDrillQs] = useState<Question[]>([])
  const [companyAiLoading, setCompanyAiLoading] = useState(false)
  const [companyDrillSource, setCompanyDrillSource] = useState<'bank' | 'ai-live' | 'ai-cached'>('bank')
  const companyCacheRef = useRef<Record<string, Question[]>>({})
  const companySessionRef = useRef<{ slug: string; startedAt: number } | null>(null)
  const [sessionQs, setSessionQs] = useState<Question[]>([])
  const [sessionAns, setSessionAns] = useState<{ answered: number; correct: number; wrongIds: string[] }>({
    answered: 0,
    correct: 0,
    wrongIds: [],
  })
  const [testSummary, setTestSummary] = useState<{
    mode: 'track' | 'missed' | 'timed' | 'company'
    label: string
    phase: DifficultyLevel
    total: number
    answered: number
    correct: number
    wrongIds: string[]
    unlockedNext: DifficultyLevel | null
    questionsUsed: Question[]
  } | null>(null)

  // AI Engine, Phase Difficulty & Error Track Analysis state
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(1)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiStatus, setAiStatus] = useState<'idle' | 'live' | 'cached' | 'fallback'>('idle')
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([])
  const [loadingAttempts, setLoadingAttempts] = useState(false)
  const [lastAttemptMeta, setLastAttemptMeta] = useState<{ secs: number; errorType: ErrorType | null } | null>(null)
  const qStartRef = useRef<number>(Date.now())
  const autoFetchedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  // Auto-reset question timer whenever a new question appears
  useEffect(() => {
    if (selectedOpt === null) qStartRef.current = Date.now()
  }, [qIdx, category, selectedOpt, activeView])

  // Load saved attempts & today's AI questions from Supabase on login
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !profile || profile.isDemo) return
    setLoadingAttempts(true)
    const dayKey = getISTDayKey()
    Promise.all([
      supabase
        .from('question_attempts')
        .select('*')
        .eq('user_id', profile.id)
        .order('attempted_at', { ascending: false })
        .limit(120),
      supabase
        .from('daily_ai_questions')
        .select('*')
        .eq('user_id', profile.id)
        .eq('day_key', dayKey),
    ])
      .then(([attRes, aiRes]) => {
        if (attRes.data) setAttempts(attRes.data as QuestionAttempt[])
        if (aiRes.data?.length) {
          const cachedQs: Question[] = []
          for (const row of aiRes.data) {
            if (Array.isArray(row.questions)) cachedQs.push(...row.questions)
          }
          if (cachedQs.length > 0) {
            setQuestions((prev) => {
              const seen = new Set(prev.map((q) => q.id))
              return [...cachedQs.filter((q) => !seen.has(q.id)), ...prev]
            })
            setAiStatus('cached')
          }
        }
      })
      .finally(() => setLoadingAttempts(false))
  }, [profile])

  // Compute weak tags from attempts so Gemini targets the student's errors
  const weakTags = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const a of attempts) {
      if (!a.is_correct && a.tag) counts[a.tag] = (counts[a.tag] || 0) + 1
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag]) => tag)
  }, [attempts])

  const generateAIQuestions = useCallback(
    async (targetCat: QuestionCategory, diff: DifficultyLevel, forceNew = false) => {
      const cat = targetCat === 'missed' ? 'mixed' : targetCat
      const dayKey = getISTDayKey()
      setAiLoading(true)
      try {
        if (!forceNew && isSupabaseConfigured && supabase && profile && !profile.isDemo) {
          const { data } = await supabase
            .from('daily_ai_questions')
            .select('questions')
            .eq('user_id', profile.id)
            .eq('day_key', dayKey)
            .eq('category', cat)
            .eq('difficulty', diff)
            .maybeSingle()
          if (data?.questions?.length) {
            setQuestions((prev) => {
              const seen = new Set(prev.map((q) => q.id))
              return [...(data.questions as Question[]).filter((q) => !seen.has(q.id)), ...prev]
            })
            setAiStatus('cached')
            notify('Loaded today’s unique AI set')
            return
          }
        }

        const res = await fetch('/api/generate-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: cat,
            difficulty: diff,
            count: 8,
            dayKey,
            userSeed: profile?.id || 'guest',
            weakTags,
            existingPrompts: attempts.slice(0, 8).map((a) => a.prompt),
          }),
        })
        const data = await res.json()
        if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
          setAiStatus('fallback')
          notify(data?.error ? `AI offline: ${data.error}` : 'Using local question bank')
          return
        }

        const fallbackCat = cat === 'mixed' ? 'quant' : cat
        const validated = filterValidUniqueQuestions(
          data.questions,
          [...questions, ...attempts],
          fallbackCat,
          diff
        )
        const fresh = validated.accepted
        if (fresh.length === 0) {
          setAiStatus('fallback')
          notify('Using verified local question bank (no new unique AI questions)')
          return
        }

        setQuestions((prev) => {
          const seen = new Set(prev.map((q) => q.id))
          return [...fresh.filter((q) => !seen.has(q.id)), ...prev]
        })
        setQIdx(0)
        setSelectedOpt(null)
        setHeldQ(null)
        setAiStatus('live')
        notify(
          `Loaded ${fresh.length} validated AI questions (${PHASE_META[diff].short})`
        )

        if (isSupabaseConfigured && supabase && profile && !profile.isDemo) {
          supabase
            .from('daily_ai_questions')
            .upsert(
              {
                user_id: profile.id,
                day_key: dayKey,
                category: cat,
                difficulty: diff,
                questions: fresh,
              },
              { onConflict: 'user_id,day_key,category,difficulty' }
            )
            .then(() => {})
        }
      } catch {
        setAiStatus('fallback')
        notify('AI endpoint unavailable — using local bank')
      } finally {
        setAiLoading(false)
      }
    },
    [attempts, notify, profile, weakTags]
  )

  // Automatically load/generate today's fresh AI question set (keyed by 5:00 AM daily reset)
  useEffect(() => {
    if (activeView !== 'practice' || category === 'missed' || timedMode || reattemptList || testSummary || activeCompanyDrill) return
    const dayKey = getISTDayKey(nowTick)
    const key = `${dayKey}:${category}:${difficulty}`
    if (autoFetchedRef.current.has(key)) return
    autoFetchedRef.current.add(key)
    generateAIQuestions(category, difficulty, false)
  }, [activeCompanyDrill, activeView, category, difficulty, generateAIQuestions, nowTick, reattemptList, testSummary, timedMode])

  // Math Sprint
  const [sprintActive, setSprintActive] = useState(false)
  const [sprintTime, setSprintTime] = useState(60)
  const [sprintScore, setSprintScore] = useState(0)
  const [sprintQ, setSprintQ] = useState({ a: 12, b: 8, op: '+', ans: 20 })
  const [sprintInput, setSprintInput] = useState('')
  const sprintInputRef = useRef<HTMLInputElement>(null)

  // Speaking & Essay
  const [speakTab, setSpeakTab] = useState<'jam' | 'hr' | 'essay'>('jam')
  const [topicIdx, setTopicIdx] = useState(0)
  const [speakText, setSpeakText] = useState('')
  const [speakSec, setSpeakSec] = useState(60)
  const [speakRunning, setSpeakRunning] = useState(false)
  const [micOn, setMicOn] = useState(false)
  const [evalChecks, setEvalChecks] = useState<boolean[]>([false, false, false, false, false])
  const recRef = useRef<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cloudHydratedRef = useRef(false)

  // Profile editor state
  const [profName, setProfName] = useState('')
  const [profCollege, setProfCollege] = useState('')
  const [profDate, setProfDate] = useState('2027-02-01')
  const [savingProf, setSavingProf] = useState(false)

  useEffect(() => {
    if (!profile) return
    setProfName(profile.display_name || '')
    setProfCollege(profile.college || 'SNIST, Hyderabad')
    setProfDate(profile.target_drive_date || '2027-02-01')
  }, [profile])

  // Debounced cloud sync of full dashboard state to Supabase profiles.workspace_state
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !profile || profile.isDemo || !cloudHydratedRef.current) return
    const timer = window.setTimeout(() => {
      supabase!
        .from('profiles')
        .upsert(
          {
            id: profile.id,
            email: profile.email,
            display_name: profile.display_name,
            college: profile.college || 'SNIST, Hyderabad',
            target_drive_date: profile.target_drive_date || '2027-02-01',
            xp: ws.xp,
            credits: ws.credits,
            level: calcLevel(ws.xp).level,
            streak: ws.streak,
            last_active_date: ws.lastActiveDay || null,
            workspace_state: ws,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .then(() => {})
    }, 800)
    return () => window.clearTimeout(timer)
  }, [ws, profile])

  // Persist workspace state cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ws))
    } catch {}
  }, [ws])

  // Flush queued offline database writes on login and when connection returns
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !profile || profile.isDemo) return
    const flush = async () => {
      const pending = loadPendingWrites().filter((w) => w.userId === profile.id)
      if (pending.length === 0) return
      let flushed = 0
      for (const item of pending) {
        try {
          const { error } = await supabase!.from(item.table).insert(item.payload)
          if (!error) {
            removePendingWrite(item.id)
            flushed++
          }
        } catch {}
      }
      if (flushed > 0) notify(`Synced ${flushed} queued attempt${flushed > 1 ? 's' : ''} to cloud`)
    }
    flush()
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [notify, profile])

  // Restore incomplete practice session after accidental refresh/disconnect
  useEffect(() => {
    if (!profile || sessionRestoredRef.current) return
    sessionRestoredRef.current = true
    const snap = loadActiveSession(profile.id, getISTDayKey())
    if (!snap) return
    if (snap.activeCompanyDrill && snap.companyDrillQs.length > 0) {
      setActiveCompanyDrill(snap.activeCompanyDrill)
      setCompanyDrillQs(snap.companyDrillQs)
    }
    if (snap.timedMode && snap.timedList.length > 0 && snap.timedSec > 0) {
      setTimedMode(true)
      setTimedList(snap.timedList)
      setTimedSec(snap.timedSec)
    }
    setCategory(snap.category)
    setDifficulty(snap.difficulty)
    setQIdx(snap.qIdx)
    setSessionQs(snap.sessionQs || [])
    setSessionAns(snap.sessionAns || { answered: 0, correct: 0, wrongIds: [] })
    setActiveView('practice')
    notify('Restored your incomplete practice session')
  }, [notify, profile])

  // Persist active practice session while in progress; clear on completion
  useEffect(() => {
    if (!profile) return
    if (testSummary || activeView !== 'practice') {
      if (testSummary) clearActiveSession()
      return
    }
    if (sessionAns.answered === 0 && !timedMode && !activeCompanyDrill) return
    saveActiveSession({
      userId: profile.id,
      dayKey: getISTDayKey(),
      category,
      qIdx,
      difficulty,
      timedMode,
      timedSec,
      timedList,
      activeCompanyDrill,
      companyDrillQs,
      sessionQs,
      sessionAns,
      savedAt: Date.now(),
    })
  }, [activeCompanyDrill, activeView, category, companyDrillQs, difficulty, profile, qIdx, sessionAns, sessionQs, testSummary, timedList, timedMode, timedSec])

  const updateWs = useCallback(
    (updater: (prev: LocalWorkspaceState) => LocalWorkspaceState) => {
      setWs((prev) => {
        const next = updater(prev)
        // Check newly unlocked badges
        for (const b of BADGES) {
          if (!next.badges.includes(b.id) && b.check(next)) {
            next.badges = [...next.badges, b.id]
            notify(`Badge unlocked: ${b.name}`)
            playBeep(next.sound, 784, 0.14, 0.06, 0)
            playBeep(next.sound, 1046, 0.2, 0.06, 0.1)
          }
        }
        return next
      })
    },
    [notify]
  )

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle('dark', next)
      localStorage.setItem('pq_theme', next ? 'dark' : 'light')
      return next
    })
  }, [])

  // Global shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        toggleTheme()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleTheme])

  // Sync live data from Supabase (with /api/trends live fallback and explicit error handling)
  const syncLiveData = useCallback(async (opts?: { silent?: boolean }) => {
    const fetchLiveTrendsFallback = async (): Promise<{ items: PlacementTrend[]; updatedAt: string } | null> => {
      try {
        const res = await fetch('/api/trends', { cache: 'no-store' })
        if (!res.ok) return null
        const data = await res.json()
        if (Array.isArray(data?.items) && data.items.length > 0) {
          return { items: data.items, updatedAt: data.fetchedAt || new Date().toISOString() }
        }
      } catch {
        // ignore network/offline fallback errors
      }
      return null
    }

    const fmtTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    if (!isSupabaseConfigured || !supabase) {
      setSyncing(true)
      const fallback = await fetchLiveTrendsFallback()
      if (fallback) {
        setTrends(fallback.items)
        setTrendsMeta({ source: 'live-api', updatedAt: fallback.updatedAt, error: null })
        setLastSyncedAt(`Live Feed · ${fmtTime()}`)
        lastSyncEpochRef.current = Date.now()
        if (!opts?.silent) notify('AI & hiring news synced from live feed')
      } else {
        setTrendsMeta((prev) => ({
          source: prev.source === 'live-api' ? 'live-api' : 'cached',
          updatedAt: prev.updatedAt,
          error: 'Supabase not connected — showing baseline reports',
        }))
        setLastSyncedAt(`Local · ${fmtTime()}`)
        if (!opts?.silent) notify('Synced locally (connect Supabase for live cloud)')
      }
      setSyncing(false)
      return
    }

    setSyncing(true)
    try {
      const [cRes, tRes, qRes] = await Promise.all([
        supabase.from('company_patterns').select('*'),
        supabase.from('placement_trends').select('*').order('updated_at', { ascending: false }),
        supabase.from('questions').select('*'),
      ])

      const errors: string[] = []
      if (cRes.error) errors.push(`patterns: ${cRes.error.message}`)
      if (tRes.error) errors.push(`trends: ${tRes.error.message}`)
      if (qRes.error) errors.push(`questions: ${qRes.error.message}`)

      if (!cRes.error && cRes.data?.length) setCompanies(cRes.data)
      if (!qRes.error && qRes.data?.length) {
        setQuestions(qRes.data.map((q: any) => ({ ...q, options: Array.isArray(q.options) ? q.options : [] })))
      }

      if (!tRes.error && tRes.data?.length) {
        setTrends(tRes.data)
        const newest = tRes.data[0]?.updated_at || tRes.data[0]?.published_at || new Date().toISOString()
        setTrendsMeta({ source: 'live-db', updatedAt: newest, error: null })
      } else {
        const fallback = await fetchLiveTrendsFallback()
        if (fallback) {
          setTrends(fallback.items)
          setTrendsMeta({
            source: 'live-api',
            updatedAt: fallback.updatedAt,
            error: tRes.error ? `DB trends unavailable (${tRes.error.message})` : null,
          })
        } else {
          setTrendsMeta({
            source: 'cached',
            updatedAt: null,
            error: tRes.error ? tRes.error.message : 'No live trends rows found in Supabase yet',
          })
        }
      }

      lastSyncEpochRef.current = Date.now()
      if (errors.length === 0) {
        setLastSyncedAt(`Live · ${fmtTime()}`)
        if (!opts?.silent) notify('Live placement data synced')
      } else if (errors.length < 3) {
        setLastSyncedAt(`Partial · ${fmtTime()}`)
        if (!opts?.silent) notify(`Partial sync (${errors[0]})`)
      } else {
        setLastSyncedAt(`Cached · ${fmtTime()}`)
        if (!opts?.silent) notify(`Sync error: ${errors[0]}`)
      }
    } catch (err: any) {
      setTrendsMeta((prev) => ({
        ...prev,
        error: err?.message || 'Network error during sync',
      }))
      setLastSyncedAt(`Offline · ${fmtTime()}`)
      if (!opts?.silent) notify('Sync failed — keeping cached data')
    } finally {
      setSyncing(false)
    }
  }, [notify])

  // Keep daysLeft, IST streak key, and live news fresh when tab stays open or regains focus
  useEffect(() => {
    const tick = () => setNowTick(Date.now())
    const id = window.setInterval(tick, 60_000)
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        setNowTick(Date.now())
        if (Date.now() - lastSyncEpochRef.current > 5 * 60_000) {
          syncLiveData({ silent: true })
        }
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [syncLiveData])

  // Auth & Realtime init — never auto-enter dashboard without user permission on a fresh load
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      try {
        const saved = localStorage.getItem('pq_v2_demo_profile')
        if (saved) setPendingProfile(JSON.parse(saved))
      } catch {}
      syncLiveData({ silent: true })
      setAuthReady(true)
      return
    }

    const loadProfile = async (userId: string, email: string, requireConfirm: boolean) => {
      const { data } = await supabase!.from('profiles').select('*').eq('id', userId).single()
      const hydratedProfile: UserProfile = data || {
        id: userId,
        email,
        display_name: email.split('@')[0],
        college: 'SNIST, Hyderabad',
        target_drive_date: '2027-02-01',
        xp: 0,
        credits: 50,
        level: 1,
        streak: 0,
        last_active_date: null,
      }

      if (requireConfirm && !sessionConfirmedRef.current) {
        setPendingProfile(hydratedProfile)
        setProfile(null)
        return
      }

      if (data?.workspace_state && Object.keys(data.workspace_state).length > 0) {
        const remote = data.workspace_state as Partial<LocalWorkspaceState>
        const base = defaultWorkspace()
        setWs({
          ...base,
          ...remote,
          catStats: { ...base.catStats, ...(remote.catStats || {}) },
          daily: remote.daily && remote.daily.date === todayKey() ? remote.daily : base.daily,
        })
      }
      cloudHydratedRef.current = true
      setPendingProfile(null)
      setProfile(hydratedProfile)
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) loadProfile(session.user.id, session.user.email || '', true)
      setAuthReady(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        sessionConfirmedRef.current = true
        setRecoveryMsg(null)
        setNewPassword('')
        setRecoveryOpen(true)
      }
      if (event === 'SIGNED_IN') {
        sessionConfirmedRef.current = true
      }
      if (session?.user) {
        // Only auto-open on an explicit sign-in event; INITIAL_SESSION asks permission first.
        const requireConfirm = event === 'INITIAL_SESSION' && !sessionConfirmedRef.current
        loadProfile(session.user.id, session.user.email || '', requireConfirm)
      } else {
        sessionConfirmedRef.current = false
        cloudHydratedRef.current = false
        setPendingProfile(null)
        setProfile(null)
      }
    })

    syncLiveData({ silent: true })

    const channel = supabase
      .channel('live-placement-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'placement_trends' }, () => syncLiveData({ silent: true }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_patterns' }, () => syncLiveData({ silent: true }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, () => syncLiveData({ silent: true }))
      .subscribe()

    return () => {
      listener.subscription.unsubscribe()
      supabase?.removeChannel(channel)
    }
  }, [syncLiveData])

  const handleContinuePending = async () => {
    if (!pendingProfile) return
    sessionConfirmedRef.current = true
    if (pendingProfile.isDemo || !isSupabaseConfigured || !supabase) {
      setProfile(pendingProfile)
      setPendingProfile(null)
      notify(`Welcome back, ${pendingProfile.display_name}`)
      return
    }
    if (pendingProfile && (pendingProfile as any).workspace_state && Object.keys((pendingProfile as any).workspace_state).length > 0) {
      const remote = (pendingProfile as any).workspace_state as Partial<LocalWorkspaceState>
      const base = defaultWorkspace()
      setWs({
        ...base,
        ...remote,
        catStats: { ...base.catStats, ...(remote.catStats || {}) },
        daily: remote.daily && remote.daily.date === todayKey() ? remote.daily : base.daily,
      })
    }
    cloudHydratedRef.current = true
    setProfile(pendingProfile)
    setPendingProfile(null)
    notify(`Welcome back, ${pendingProfile.display_name}`)
  }

  const handleDemoLogin = (name: string) => {
    sessionConfirmedRef.current = true
    const demo: UserProfile = {
      id: 'local-preview',
      email: 'student@example.com',
      display_name: name,
      college: 'SNIST, Hyderabad',
      target_drive_date: '2027-02-01',
      xp: ws.xp,
      credits: ws.credits,
      level: calcLevel(ws.xp).level,
      streak: ws.streak,
      last_active_date: todayKey(),
      isDemo: true,
    }
    setPendingProfile(null)
    setProfile(demo)
    localStorage.setItem('pq_v2_demo_profile', JSON.stringify(demo))
    notify('Signed in to Local Preview Mode')
  }

  const handleSignOut = async () => {
    sessionConfirmedRef.current = false
    if (isSupabaseConfigured && supabase && !(profile?.isDemo || pendingProfile?.isDemo)) {
      await supabase.auth.signOut()
    }
    localStorage.removeItem('pq_v2_demo_profile')
    cloudHydratedRef.current = false
    setPendingProfile(null)
    setProfile(null)
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return
    const nextName = profName.trim() || profile.display_name
    const nextCollege = profCollege.trim() || 'SNIST, Hyderabad'
    const nextDate = profDate || '2027-02-01'
    setSavingProf(true)
    try {
      if (isSupabaseConfigured && supabase && !profile.isDemo) {
        const { error } = await supabase
          .from('profiles')
          .upsert(
            {
              id: profile.id,
              email: profile.email,
              display_name: nextName,
              college: nextCollege,
              target_drive_date: nextDate,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          )
        if (error) throw error
      }
      const updated: UserProfile = {
        ...profile,
        display_name: nextName,
        college: nextCollege,
        target_drive_date: nextDate,
      }
      setProfile(updated)
      if (profile.isDemo) {
        localStorage.setItem('pq_v2_demo_profile', JSON.stringify(updated))
      }
      notify('Profile updated')
    } catch (err: any) {
      notify(err?.message ? `Save failed: ${err.message}` : 'Could not save profile — please try again')
    } finally {
      setSavingProf(false)
    }
  }

  const markActivity = (prev: LocalWorkspaceState, units = 1): LocalWorkspaceState => {
    const tk = todayKey()
    const yk = getISTOffsetCalendarKey(-1)
    const streak =
      prev.lastActiveDay === tk
        ? Math.max(1, prev.streak || 0)
        : prev.lastActiveDay === yk
        ? Math.max(1, (prev.streak || 0) + 1)
        : 1
    return {
      ...prev,
      streak,
      lastActiveDay: tk,
      activity: { ...prev.activity, [tk]: (prev.activity[tk] || 0) + units },
    }
  }

  const awardXP = useCallback(
    (deltaXP: number, deltaCredits: number, cat?: string, qId?: string, ok = true) => {
      updateWs((prev) => {
        const nextXP = prev.xp + deltaXP
        const nextCredits = prev.credits + deltaCredits
        if (calcLevel(nextXP).level > calcLevel(prev.xp).level) {
          playBeep(prev.sound, 523, 0.08, 0.06, 0)
          playBeep(prev.sound, 659, 0.08, 0.06, 0.08)
          playBeep(prev.sound, 1046, 0.2, 0.07, 0.16)
          notify(`Level up! Now Level ${calcLevel(nextXP).level}`)
        }
        return { ...prev, xp: nextXP, credits: nextCredits }
      })

      if (isSupabaseConfigured && supabase && profile && !profile.isDemo && cat) {
        const progressPayload = {
          user_id: profile.id,
          category: cat,
          question_id: qId,
          is_correct: ok,
          xp_earned: deltaXP,
        }
        const writeId = `prog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        supabase
          .from('user_progress')
          .insert(progressPayload)
          .then(({ error }) => {
            if (error) {
              enqueueWrite({ id: writeId, table: 'user_progress', userId: profile.id, payload: progressPayload, createdAt: Date.now() })
            }
          })
      }
    },
    [notify, profile, updateWs]
  )

  const unlockedPhases = useMemo<DifficultyLevel[]>(() => {
    const raw = ws.unlockedPhases
    if (!Array.isArray(raw) || raw.length === 0) return [1]
    return raw.includes(1) ? raw : ([1, ...raw] as DifficultyLevel[])
  }, [ws.unlockedPhases])

  // Filtered Practice questions (isolated for Company Drills; Daily Quest excludes questions attempted since 5:00 AM)
  const filteredQs = useMemo(() => {
    if (activeCompanyDrill && companyDrillQs.length > 0) return companyDrillQs
    if (reattemptList && reattemptList.length > 0) return reattemptList
    if (timedMode && timedList.length > 0) return timedList
    if (category === 'missed') return questions.filter((q) => ws.missedIds.includes(q.id))
    const cutoff = getLast5AM(nowTick)
    const base = category === 'mixed' ? questions : questions.filter((q) => q.category === category)
    return base.filter((q) => !ws.attemptedAt?.[q.id] || ws.attemptedAt[q.id] < cutoff)
  }, [activeCompanyDrill, category, companyDrillQs, nowTick, questions, reattemptList, timedList, timedMode, ws.attemptedAt, ws.missedIds])

  const nextUnlockMs = useMemo(() => {
    if (category === 'missed' || activeCompanyDrill) return null
    return msUntilNext5AM(nowTick)
  }, [activeCompanyDrill, category, nowTick])

  // Keep the question visible while user reads explanation after answering
  const currentQ = selectedOpt !== null && heldQ ? heldQ : filteredQs[qIdx % Math.max(1, filteredQs.length)]
  const isLastQuestion =
    filteredQs.length > 0 &&
    (timedMode || category === 'missed' || Boolean(reattemptList) || Boolean(activeCompanyDrill)
      ? qIdx >= filteredQs.length - 1
      : filteredQs.length === 1)

  const finishCurrentTest = useCallback(
    (overrideStats?: { answered: number; correct: number; wrongIds: string[] }) => {
      const stats = overrideStats || sessionAns
      const pool =
        activeCompanyDrill && companyDrillQs.length > 0
          ? companyDrillQs
          : reattemptList && reattemptList.length > 0
          ? reattemptList
          : timedMode && timedList.length > 0
          ? timedList
          : sessionQs.length > 0
          ? sessionQs
          : filteredQs
      const total = Math.max(stats.answered, pool.length)
      const accuracy = total > 0 ? Math.round((stats.correct / total) * 100) : 0
      const mode: 'track' | 'missed' | 'timed' | 'company' = activeCompanyDrill
        ? 'company'
        : timedMode
        ? 'timed'
        : category === 'missed'
        ? 'missed'
        : 'track'
      const label = activeCompanyDrill
        ? `${activeCompanyDrill.name} Drill`
        : timedMode
        ? '15-Q Timed Mock'
        : category === 'missed'
        ? 'Missed Questions Review'
        : category === 'core'
        ? 'Core CS Track'
        : `${category.charAt(0).toUpperCase() + category.slice(1)} Track`

      let unlockedNext: DifficultyLevel | null = null
      if (mode === 'track' && total > 0 && accuracy >= 70 && difficulty < 4) {
        const nextLvl = (difficulty + 1) as DifficultyLevel
        if (!unlockedPhases.includes(nextLvl)) {
          unlockedNext = nextLvl
          updateWs((prev) => {
            const curr = Array.isArray(prev.unlockedPhases) && prev.unlockedPhases.length ? prev.unlockedPhases : [1]
            return curr.includes(nextLvl) ? prev : { ...prev, unlockedPhases: [...curr, nextLvl].sort() as DifficultyLevel[] }
          })
          playBeep(ws.sound, 784, 0.22, 0.06, 0.05)
          notify(`Phase Unlocked: ${PHASE_META[nextLvl].short}!`)
        }
      }

      setTimedMode(false)
      setSelectedOpt(null)
      setHeldQ(null)
      setTestSummary({
        mode,
        label,
        phase: difficulty,
        total,
        answered: stats.answered,
        correct: stats.correct,
        wrongIds: stats.wrongIds,
        unlockedNext,
        questionsUsed: pool,
      })
    },
    [activeCompanyDrill, category, companyDrillQs, difficulty, filteredQs, notify, reattemptList, sessionAns, sessionQs, timedList, timedMode, unlockedPhases, updateWs, ws.sound]
  )

  const startTrack = (cat: QuestionCategory) => {
    setActiveCompanyDrill(null)
    setCompanyDrillQs([])
    setTimedMode(false)
    setTimedList([])
    setReattemptList(null)
    setTestSummary(null)
    setSessionQs([])
    setSessionAns({ answered: 0, correct: 0, wrongIds: [] })
    setCategory(cat)
    setQIdx(0)
    setSelectedOpt(null)
    setHeldQ(null)
    setActiveView('practice')
  }

  const resolveCompanyDrillBank = (company: CompanyPattern): Question[] | null => {
    const slug = (company.slug || '').toLowerCase().trim()
    const name = (company.name || '').toLowerCase().trim()
    if (COMPANY_DRILLS[slug]) return COMPANY_DRILLS[slug]
    const key = `${slug} ${name}`
    if (key.includes('tcs')) return COMPANY_DRILLS.tcs
    if (key.includes('infosys') || key.includes('infy')) return COMPANY_DRILLS.infosys
    if (key.includes('cognizant') || key.includes('genc')) return COMPANY_DRILLS.cognizant
    if (key.includes('accenture')) return COMPANY_DRILLS.accenture
    if (key.includes('wipro')) return COMPANY_DRILLS.wipro
    if (key.includes('hcl')) return COMPANY_DRILLS.hcltech
    if (key.includes('zoho')) return COMPANY_DRILLS.zoho
    return null
  }

  const startCompanyDrill = async (company: CompanyPattern) => {
    const bank = resolveCompanyDrillBank(company)
    if (!bank || bank.length === 0) {
      notify(`No dedicated drill found for ${company.name} yet`)
      return
    }
    const dayKey = getISTDayKey()
    const slugKey = (company.slug || company.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const cacheKey = `company:${dayKey}:${slugKey}`
    const cached = companyCacheRef.current[cacheKey]
    const initialQs = cached && cached.length > 0 ? cached : bank
    const token = Date.now()
    companySessionRef.current = { slug: slugKey, startedAt: token }

    setActiveCompanyDrill(company)
    setCompanyDrillQs(initialQs)
    setCompanyDrillSource(cached && cached.length > 0 ? 'ai-cached' : 'bank')
    setTimedMode(false)
    setTimedList([])
    setReattemptList(null)
    setTestSummary(null)
    setSessionQs(initialQs)
    setSessionAns({ answered: 0, correct: 0, wrongIds: [] })
    setQIdx(0)
    setSelectedOpt(null)
    setHeldQ(null)
    setActiveView('practice')

    if (cached && cached.length > 0) {
      notify(`Loaded today’s ${company.name} AI Trend Drill (${cached.length} Qs)`)
      return
    }

    setCompanyAiLoading(true)
    try {
      const dbCat = `company_${slugKey}`
      if (isSupabaseConfigured && supabase && profile && !profile.isDemo) {
        const { data } = await supabase
          .from('daily_ai_questions')
          .select('questions')
          .eq('user_id', profile.id)
          .eq('day_key', dayKey)
          .eq('category', dbCat)
          .eq('difficulty', difficulty)
          .maybeSingle()
        if (data?.questions?.length) {
          const dbQs = data.questions as Question[]
          companyCacheRef.current[cacheKey] = dbQs
          if (companySessionRef.current?.slug === slugKey && companySessionRef.current.startedAt === token) {
            setCompanyDrillQs(dbQs)
            setSessionQs(dbQs)
            setCompanyDrillSource('ai-cached')
            notify(`Loaded today’s ${company.name} AI Trend Drill (${dbQs.length} Qs)`)
          }
          return
        }
      }

      const res = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'core',
          difficulty,
          count: 6,
          dayKey,
          userSeed: profile?.id || 'guest',
          company: {
            slug: slugKey,
            name: company.name,
            focus: company.key_focus,
            rounds: company.rounds,
          },
          trends: trends.slice(0, 4).map((t) => `${t.title}: ${t.summary}`),
          weakTags,
          existingPrompts: bank.map((q) => q.prompt),
        }),
      })
      const data = await res.json()
      if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        notify(`Started ${company.name} FY27 Bank (${bank.length} Qs)`)
        return
      }
      const fresh = data.questions as Question[]
      companyCacheRef.current[cacheKey] = fresh
      if (companySessionRef.current?.slug === slugKey && companySessionRef.current.startedAt === token) {
        setCompanyDrillQs(fresh)
        setSessionQs(fresh)
        setCompanyDrillSource('ai-live')
        setQIdx(0)
        setSelectedOpt(null)
        setHeldQ(null)
        notify(`Generated today’s ${company.name} AI Trend Drill (${fresh.length} Qs)`)
      }

      if (isSupabaseConfigured && supabase && profile && !profile.isDemo) {
        supabase
          .from('daily_ai_questions')
          .upsert(
            {
              user_id: profile.id,
              day_key: dayKey,
              category: dbCat,
              difficulty,
              questions: fresh,
            },
            { onConflict: 'user_id,day_key,category,difficulty' }
          )
          .then(() => {})
      }
    } catch {
      notify(`Started ${company.name} FY27 Bank (${bank.length} Qs)`)
    } finally {
      setCompanyAiLoading(false)
    }
  }

  const reattemptCurrentSummary = () => {
    if (!testSummary) return
    const pool = testSummary.questionsUsed.length > 0 ? testSummary.questionsUsed : questions.slice(0, 10)
    if (testSummary.mode === 'company' && activeCompanyDrill) {
      setCompanyDrillQs(pool)
      setTimedMode(false)
      setReattemptList(null)
    } else if (testSummary.mode === 'timed') {
      setTimedList(pool)
      setTimedMode(true)
      setTimedSec(15 * 60)
      setReattemptList(null)
    } else {
      setTimedMode(false)
      setReattemptList(pool)
    }
    setSessionQs(pool)
    setSessionAns({ answered: 0, correct: 0, wrongIds: [] })
    setTestSummary(null)
    setQIdx(0)
    setSelectedOpt(null)
    setHeldQ(null)
    notify('Reattempt started')
  }

  const resetTrackCooldown = () => {
    const ids = (category === 'mixed' ? questions : questions.filter((q) => q.category === category)).map((q) => q.id)
    updateWs((prev) => {
      const nextMap = { ...(prev.attemptedAt || {}) }
      for (const id of ids) delete nextMap[id]
      return { ...prev, attemptedAt: nextMap }
    })
    setReattemptList(null)
    setTestSummary(null)
    setSessionQs([])
    setSessionAns({ answered: 0, correct: 0, wrongIds: [] })
    setQIdx(0)
    setSelectedOpt(null)
    setHeldQ(null)
    notify('Track unlocked for fresh practice')
  }

  const startTimedTest = () => {
    const cutoff = getLast5AM(Date.now())
    const unlocked = questions.filter((q) => !ws.attemptedAt?.[q.id] || ws.attemptedAt[q.id] < cutoff)
    const pool = unlocked.length >= 15 ? unlocked : questions
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 15)
    setTimedList(shuffled)
    setReattemptList(null)
    setTestSummary(null)
    setSessionQs(shuffled)
    setSessionAns({ answered: 0, correct: 0, wrongIds: [] })
    setTimedMode(true)
    setTimedSec(15 * 60)
    setCategory('mixed')
    setQIdx(0)
    setSelectedOpt(null)
    setHeldQ(null)
    setActiveView('practice')
    notify(
      unlocked.length >= 15
        ? '15-Q Timed Mock started with fresh questions (15:00)'
        : 'Fewer than 15 unlocked Qs left — mixing in review questions'
    )
  }

  // Timed test countdown
  useEffect(() => {
    if (!timedMode || activeView !== 'practice' || timedSec <= 0) return
    const id = window.setInterval(() => {
      setTimedSec((s) => {
        if (s <= 1) {
          finishCurrentTest()
          notify('15-Q Timed Test finished!')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [activeView, finishCurrentTest, notify, timedMode, timedSec])

  const answerQuestion = useCallback(
    (idx: number) => {
      if (!currentQ || selectedOpt !== null) return
      setHeldQ(currentQ)
      setSelectedOpt(idx)
      const ok = idx === currentQ.answer_index
      const nextCombo = ok ? combo + 1 : 0
      setCombo(nextCombo)

      const timeTakenMs = Math.max(500, Date.now() - qStartRef.current)
      const secs = Math.round(timeTakenMs / 1000)
      const qDiff: DifficultyLevel = currentQ.difficulty || difficulty
      const targetSec = PHASE_META[qDiff].targetSec
      const priorTagHistory = attempts.filter(
        (a) => (a.tag || a.category) === (currentQ.tag || currentQ.category)
      )
      const errorType: ErrorType | null = classifyErrorEvidence({
        isCorrect: ok,
        secs,
        targetSec,
        previouslyMissedQuestion: ws.missedIds.includes(currentQ.id),
        priorTagAttempts: priorTagHistory.length,
        priorTagWrong: priorTagHistory.filter((a) => !a.is_correct).length,
      })
      setLastAttemptMeta({ secs, errorType })

      playBeep(ws.sound, ok ? 659 : 220, ok ? 0.14 : 0.18, 0.05)

      const dayKey = getISTDayKey()
      const attemptRow: QuestionAttempt = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        question_id: currentQ.id,
        category: currentQ.category,
        tag: currentQ.tag,
        difficulty: qDiff,
        prompt: currentQ.prompt,
        options: currentQ.options,
        answer_index: currentQ.answer_index,
        selected_index: idx,
        is_correct: ok,
        time_taken_ms: timeTakenMs,
        error_type: errorType,
        explanation: currentQ.explanation,
        day_key: dayKey,
        source: currentQ.source || 'bank',
        attempted_at: new Date().toISOString(),
      }
      setAttempts((prev) => [attemptRow, ...prev].slice(0, 120))

      if (isSupabaseConfigured && supabase && profile && !profile.isDemo) {
        const attemptPayload = {
          user_id: profile.id,
          question_id: currentQ.id,
          category: currentQ.category,
          tag: currentQ.tag,
          difficulty: qDiff,
          prompt: currentQ.prompt,
          options: currentQ.options,
          answer_index: currentQ.answer_index,
          selected_index: idx,
          is_correct: ok,
          time_taken_ms: timeTakenMs,
          error_type: errorType,
          explanation: currentQ.explanation,
          day_key: dayKey,
          source: currentQ.source || 'bank',
        }
        const writeId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        supabase
          .from('question_attempts')
          .insert(attemptPayload)
          .then(({ error }) => {
            if (error) {
              enqueueWrite({ id: writeId, table: 'question_attempts', userId: profile.id, payload: attemptPayload, createdAt: Date.now() })
            }
          })
      }

      updateWs((prev) => {
        const next = markActivity(prev, 1)
        const cs = next.catStats[currentQ.category] || { a: 0, c: 0 }
        const missed = ok
          ? next.missedIds.filter((id) => id !== currentQ.id)
          : next.missedIds.includes(currentQ.id)
          ? next.missedIds
          : [...next.missedIds, currentQ.id]

        const daily = { ...next.daily }
        if (currentQ.category === 'quant' || currentQ.category === 'reasoning') daily.aptCount++
        if (currentQ.category === 'grammar' || currentQ.category === 'vocab' || currentQ.category === 'corporate') daily.commCount++
        if (currentQ.category === 'core') daily.coreCount++

        return {
          ...next,
          totalAns: next.totalAns + 1,
          totalCorrect: next.totalCorrect + (ok ? 1 : 0),
          bestCombo: Math.max(next.bestCombo, nextCombo),
          catStats: {
            ...next.catStats,
            [currentQ.category]: { a: cs.a + 1, c: cs.c + (ok ? 1 : 0) },
          },
          missedIds: missed,
          attemptedAt: activeCompanyDrill ? (next.attemptedAt || {}) : { ...(next.attemptedAt || {}), [currentQ.id]: Date.now() },
          daily,
        }
      })

      setSessionQs((prev) => (prev.some((q) => q.id === currentQ.id) ? prev : [...prev, currentQ]))
      setSessionAns((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (ok ? 1 : 0),
        wrongIds: ok || prev.wrongIds.includes(currentQ.id) ? prev.wrongIds : [...prev.wrongIds, currentQ.id],
      }))

      awardXP(ok ? 15 + qDiff * 5 : 5, ok ? 8 + qDiff * 2 : 2, currentQ.category, currentQ.id, ok)
    },
    [activeCompanyDrill, attempts, awardXP, combo, currentQ, difficulty, profile, selectedOpt, updateWs, ws.missedIds, ws.sound]
  )

  const nextQuestion = useCallback(() => {
    if (isLastQuestion) {
      finishCurrentTest()
      return
    }
    setSelectedOpt(null)
    setHeldQ(null)
    if (category === 'missed' || timedMode || reattemptList || activeCompanyDrill) {
      setQIdx((prev) => prev + 1)
    } else {
      setQIdx(0)
    }
  }, [activeCompanyDrill, category, finishCurrentTest, isLastQuestion, reattemptList, timedMode])

  // Keyboard shortcuts for Practice Arena
  useEffect(() => {
    if (activeView !== 'practice' || paletteOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) answerQuestion(Number(e.key) - 1)
      else if (e.key === 'Enter' && selectedOpt !== null) nextQuestion()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeView, answerQuestion, nextQuestion, paletteOpen, selectedOpt])

  // Math Sprint logic
  const makeSprintQ = useCallback(() => {
    const ops = ['+', '-', '×']
    const op = ops[Math.floor(Math.random() * ops.length)]
    const a = op === '×' ? Math.floor(Math.random() * 14) + 3 : Math.floor(Math.random() * 85) + 12
    const b = op === '×' ? Math.floor(Math.random() * 12) + 2 : Math.floor(Math.random() * 65) + 9
    setSprintQ({ a, b, op, ans: op === '+' ? a + b : op === '-' ? a - b : a * b })
  }, [])

  useEffect(() => {
    if (!sprintActive) return
    const id = window.setInterval(() => {
      setSprintTime((t) => {
        if (t <= 1) {
          setSprintActive(false)
          updateWs((prev) => ({
            ...markActivity(prev, 2),
            sprintBest: Math.max(prev.sprintBest, sprintScore),
          }))
          awardXP(sprintScore * 4, sprintScore * 2, 'sprint', undefined, true)
          notify(`Sprint finished — ${sprintScore} solved`)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [awardXP, notify, sprintActive, sprintScore, updateWs])

  // Speaking & Essay Guard
  useEffect(() => {
    if (!speakRunning) return
    const id = window.setInterval(() => {
      setSpeakSec((s) => {
        if (s <= 1) {
          setSpeakRunning(false)
          playBeep(ws.sound, 784, 0.2, 0.06)
          notify('Timer finished — wrap up cleanly')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [notify, speakRunning, ws.sound])

  const essayStats = useMemo(() => {
    const trimmed = speakText.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    const fillers = (trimmed.match(/\b(um+|uh+|like|basically|actually|you know|literally)\b/gi) || []).length
    const contractions = (
      trimmed.match(
        /\b(don't|can't|won't|isn't|aren't|wasn't|weren't|haven't|hasn't|hadn't|doesn't|didn't|wouldn't|couldn't|shouldn't|it's|i'm|you're|we're|they're|that's|there's|let's|i've|we've|they've|i'll|we'll|you'll)\b/gi
      ) || []
    ).length
    return { words, fillers, contractions }
  }, [speakText])

  const activePrompt = speakTab === 'hr' ? HR_PROMPTS[topicIdx % HR_PROMPTS.length] : JAM_TOPICS[topicIdx % JAM_TOPICS.length]

  const toggleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      notify('Voice input works best in Chrome or Edge')
      return
    }
    if (micOn && recRef.current) {
      recRef.current.stop()
      return
    }
    const rec = new SR()
    rec.continuous = true
    rec.interimResults = false
    rec.lang = 'en-IN'
    rec.onstart = () => setMicOn(true)
    rec.onresult = (e: any) => {
      let add = ''
      for (let i = e.resultIndex; i < e.results.length; i++) add += e.results[i][0].transcript + ' '
      setSpeakText((prev) => prev + add)
    }
    rec.onend = () => setMicOn(false)
    rec.onerror = () => setMicOn(false)
    recRef.current = rec
    try {
      rec.start()
    } catch {}
  }

  const logSpeaking = () => {
    const ticked = evalChecks.filter(Boolean).length
    const entry: SpeakEntry = {
      date: todayKey(),
      topic: activePrompt.t,
      words: essayStats.words,
      fillers: essayStats.fillers,
      contractions: essayStats.contractions,
      score: `${ticked}/5`,
    }
    updateWs((prev) => ({
      ...markActivity(prev, 2),
      speakLog: [entry, ...prev.speakLog].slice(0, 10),
      daily: { ...prev.daily, speakCount: prev.daily.speakCount + 1 },
    }))
    setEvalChecks([false, false, false, false, false])
    awardXP(35, 15, 'speaking', undefined, true)
    notify('Speaking session logged (+35 XP)')
  }

  // Export / Import JSON backup
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(ws, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `placement-quest-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify('Backup exported')
  }

  const importBackup = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        setWs({ ...defaultWorkspace(), ...parsed })
        notify('Backup restored successfully')
      } catch {
        notify('Invalid backup JSON file')
      }
    }
    reader.readAsText(file)
  }

  // Computed metrics (anchored to IST so countdown and streak heatmap never drift)
  const targetDriveDate = profile?.target_drive_date || '2027-02-01'
  const daysLeft = daysUntilDateIST(targetDriveDate, nowTick)
  const todaySolved = ws.activity[todayKey(nowTick)] || 0
  const accuracy = ws.totalAns > 0 ? Math.round((ws.totalCorrect / ws.totalAns) * 100) : 0
  const trackCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const q of questions) counts[q.category] = (counts[q.category] || 0) + 1
    return counts
  }, [questions])

  const dailyObjectives = [
    { id: 'd_apt', label: 'Solve 5 Aptitude Qs', done: ws.daily.aptCount >= 5, progress: `${Math.min(5, ws.daily.aptCount)}/5`, xp: 30 },
    { id: 'd_comm', label: 'Solve 3 Verbal / Comm Qs', done: ws.daily.commCount >= 3, progress: `${Math.min(3, ws.daily.commCount)}/3`, xp: 25 },
    { id: 'd_core', label: 'Solve 3 Core CS / Output Qs', done: ws.daily.coreCount >= 3, progress: `${Math.min(3, ws.daily.coreCount)}/3`, xp: 25 },
    { id: 'd_spk', label: 'Log 1 Speaking / Essay Drill', done: ws.daily.speakCount >= 1, progress: `${Math.min(1, ws.daily.speakCount)}/1`, xp: 35 },
  ]

  const heatmapDays = useMemo(() => {
    const arr: { key: string; val: number }[] = []
    for (let i = 27; i >= 0; i--) {
      const k = getISTOffsetCalendarKey(-i, nowTick)
      arr.push({ key: k, val: ws.activity[k] || 0 })
    }
    return arr
  }, [ws.activity, nowTick])

  const adaptiveSummary = useMemo(
    () =>
      buildAdaptiveSummary({
        attempts,
        currentPhase: difficulty,
        dailyGoal: ws.dailyGoal,
        catStats: {
          quant: ws.catStats.quant || { a: 0, c: 0 },
          reasoning: ws.catStats.reasoning || { a: 0, c: 0 },
          grammar: ws.catStats.grammar || { a: 0, c: 0 },
          vocab: ws.catStats.vocab || { a: 0, c: 0 },
          corporate: ws.catStats.corporate || { a: 0, c: 0 },
          core: ws.catStats.core || { a: 0, c: 0 },
        },
      }),
    [attempts, difficulty, ws.catStats, ws.dailyGoal]
  )

  if (!authReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading Placement Quest"
        className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] p-4 sm:p-8 flex justify-center"
      >
        <div className="w-full max-w-[1060px] space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="skeleton h-6 w-44" />
            <div className="skeleton h-7 w-28" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
                <div className="skeleton h-3 w-20" />
                <div className="skeleton h-7 w-16" />
                <div className="skeleton h-2 w-full" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
            <div className="skeleton h-4 w-36" />
            <div className="skeleton h-24 w-full" />
          </div>
          <span className="sr-only">Loading Placement Quest workspace…</span>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <AuthScreen
        onDemoLogin={handleDemoLogin}
        pendingAccount={
          pendingProfile
            ? {
                name: pendingProfile.display_name,
                email: pendingProfile.email,
                isDemo: pendingProfile.isDemo,
              }
            : null
        }
        onContinuePending={handleContinuePending}
        onDismissPending={handleSignOut}
      />
    )
  }

  const viewTitles: Record<ViewId, { title: string; subtitle: string }> = {
    overview: { title: 'Dashboard', subtitle: `${formatDriveMonthYear(targetDriveDate)} Drive` },
    analytics: { title: 'Analytics & Badges', subtitle: 'Mastery & milestones' },
    practice: activeCompanyDrill
      ? { title: `${activeCompanyDrill.name} Drill`, subtitle: `${activeCompanyDrill.tier} · Company-Specific Drill` }
      : { title: 'Practice Arena', subtitle: timedMode ? '15-Q Timed Mock Test' : 'Keys 1–4 answer · Enter next' },
    sprint: { title: 'Mental Math Sprint', subtitle: '60-second speed round' },
    mock_exam: { title: 'Company Mock Exams', subtitle: 'TCS, Infosys, Wipro, Deloitte & HCLTech' },
    coding: { title: 'Coding Practice Arena', subtitle: 'Isolated Web Worker sandbox · timeout guarded' },
    speaking: { title: 'Speaking & Essay', subtitle: 'JAM, HR & Wipro 200–260w Guard' },
    planner: { title: 'Study Planner & Readiness', subtitle: 'Transparent scoring & drive-date schedule' },
    roadmap: { title: '3-Hour Roadmap', subtitle: 'Phase 1 to Week 5 checklist' },
    companies: { title: 'Target Companies', subtitle: 'Late-Dec 2026 / FY27 patterns' },
    trends: { title: 'Tech Reports & AI', subtitle: 'NASSCOM, Naukri, foundit & Deloitte (Dec 2026)' },
    profile: { title: 'Profile', subtitle: 'Account, college & target drive date' },
    settings: { title: 'Reminders & Backup', subtitle: 'Daily targets, alerts & JSON backup' },
  }

  return (
    <div className="min-h-screen flex bg-[#fafafa] dark:bg-[#080C14] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[#6366F1] focus:text-white focus:text-xs focus:font-medium"
      >
        Skip to main content
      </a>

      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenPalette={() => setPaletteOpen(true)}
        onSignOut={handleSignOut}
        profile={profile}
        xp={ws.xp}
        credits={ws.credits}
        isLiveDb={isSupabaseConfigured && !profile.isDemo}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar — responsive & overflow-safe from 320px to 1440px */}
        <header className="sticky top-0 z-20 px-3 sm:px-6 py-2.5 border-b border-zinc-200 dark:border-slate-800/80 bg-[#fafafa]/90 dark:bg-[#080C14]/85 backdrop-blur-xl flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              className="lg:hidden min-h-[38px] min-w-[38px] rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] inline-flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex items-baseline gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                {viewTitles[activeView].title}
              </h1>
              <span className="hidden md:inline text-xs text-zinc-600 dark:text-zinc-400 truncate">
                · {viewTitles[activeView].subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => syncLiveData()}
              aria-label="Sync live placement data"
              className="min-h-[36px] lg:min-h-0 h-7 px-2 sm:px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5"
              title="Sync live placement data"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin text-blue-500' : ''}`} aria-hidden="true" />
              <span className="hidden xl:inline">{lastSyncedAt}</span>
            </button>
            <div
              className="hidden sm:inline-flex h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 items-center gap-1.5 tabular-nums"
              title={`${daysLeft} days until target drive`}
            >
              <Calendar className="w-3 h-3 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              {daysLeft} d left
            </div>
            <div
              className="h-7 px-2 sm:px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1 tabular-nums"
              title={`${ws.streak} day streak`}
            >
              <Flame className="w-3 h-3 text-amber-500" aria-hidden="true" />
              <span>{ws.streak}d</span>
              <span className="hidden sm:inline">streak</span>
            </div>
            <button
              type="button"
              onClick={() => updateWs((p) => ({ ...p, sound: !p.sound }))}
              aria-label={ws.sound ? 'Mute sound effects' : 'Enable sound effects'}
              title={ws.sound ? 'Mute sound effects' : 'Enable sound effects'}
              className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 h-7 w-7 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900 inline-flex items-center justify-center text-zinc-700 dark:text-zinc-300"
            >
              {ws.sound ? <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-[1060px] mx-auto px-3 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-6 focus:outline-none">
          {/* DASHBOARD / OVERVIEW */}
          {activeView === 'overview' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Placement Prep Workspace
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                    Daily 3-hour system: Coding (1.5h) · Aptitude (45m) · Core CS (30m) · Verbal (15m).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (ws.missedIds.length > 0 ? startTrack('missed') : notify('No missed questions yet'))}
                    className="min-h-[40px] sm:min-h-[34px] px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium text-zinc-800 dark:text-zinc-200 tabular-nums"
                  >
                    Retry Missed ({ws.missedIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={startTimedTest}
                    className="min-h-[40px] sm:min-h-[34px] px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Start 15-Q Timed Test
                  </button>
                </div>
              </div>

              {/* 4 KPI cards matching v1 */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3.5 sm:p-4">
                  <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Today&apos;s Target</div>
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                    {todaySolved} / {ws.dailyGoal}
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 mt-2.5 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.round((todaySolved / Math.max(1, ws.dailyGoal)) * 100))}%` }}
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3.5 sm:p-4">
                  <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Aptitude Accuracy</div>
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                    {accuracy}%
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5 font-mono">W1: 45% · W4: 70%</div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3.5 sm:p-4">
                  <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Best Combo</div>
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                    {ws.bestCombo}x
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5">Consecutive correct</div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3.5 sm:p-4">
                  <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Math Sprint Record</div>
                  <div className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                    {ws.sprintBest}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5">Solved in 60 seconds</div>
                </div>
              </div>

              {/* Immediately Visible Recommended Actions / Empty-State Onboarding */}
              <div className="rounded-xl border border-blue-500/25 bg-blue-50/40 dark:bg-blue-950/20 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                    {ws.totalAns === 0
                      ? 'Welcome! Start with a quick baseline to personalize your plan'
                      : `Recommended Next Step · P${adaptiveSummary.recommendation.recommended}`}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {ws.totalAns === 0
                      ? 'No practice history yet. Answer 5–10 questions to unlock Error Track Analysis, mastery scores, and spaced repetition.'
                      : adaptiveSummary.recommendation.reason}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {adaptiveSummary.dueReviewCount > 0 && (
                    <button
                      type="button"
                      onClick={() => startTrack('missed')}
                      className="min-h-[38px] sm:min-h-[32px] px-3 rounded-lg border border-rose-500/30 bg-white dark:bg-zinc-950 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                    >
                      Review {adaptiveSummary.dueReviewCount} Due
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveView('mock_exam')}
                    className="min-h-[38px] sm:min-h-[32px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-blue-500/40 transition"
                  >
                    Company Mocks
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('coding')}
                    className="min-h-[38px] sm:min-h-[32px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-blue-500/40 transition"
                  >
                    Coding Arena
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('planner')}
                    className="min-h-[38px] sm:min-h-[32px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
                  >
                    Study Planner
                  </button>
                </div>
              </div>

              {/* 28-Day Activity */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">28-Day Activity</h3>
                    <p className="text-xs text-zinc-500">Every solved question or logged drill darkens the cell.</p>
                  </div>
                </div>
                <div className="grid grid-cols-7 sm:grid-cols-[repeat(14,minmax(0,1fr))] gap-2">
                  {heatmapDays.map((d) => {
                    const bg =
                      d.val === 0
                        ? 'bg-zinc-100 dark:bg-zinc-800/70'
                        : d.val < 3
                        ? 'bg-blue-200 dark:bg-blue-900/60'
                        : d.val < 8
                        ? 'bg-blue-400 dark:bg-blue-700'
                        : 'bg-blue-600'
                    return (
                      <div
                        key={d.key}
                        title={`${d.key}: ${d.val} activities`}
                        className={`aspect-square rounded-md ${bg} border border-zinc-200/40 dark:border-zinc-700/30`}
                      />
                    )
                  })}
                </div>
              </div>

              {/* 6 Practice Tracks */}
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Practice Tracks
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TRACK_CARDS.map((t) => {
                    const Icon = TRACK_ICONS[t.id]
                    return (
                      <button
                        key={t.id}
                        onClick={() => startTrack(t.id)}
                        className="text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-blue-500/40 p-5 flex flex-col justify-between gap-4 transition group"
                      >
                        <div className="space-y-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                            <Icon className="w-4 h-4" strokeWidth={1.8} />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                              {t.title}
                            </h3>
                            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{t.desc}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
                          <span className="font-mono text-zinc-400 tabular-nums">
                            {trackCounts[t.id] || 0} questions
                          </span>
                          <span className="font-medium text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition">
                            Start →
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Daily Objectives */}
              <div className="space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Daily Objectives
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {dailyObjectives.map((obj) => {
                    const claimed = ws.daily.claimed.includes(obj.id)
                    return (
                      <div
                        key={obj.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-mono text-zinc-400 tabular-nums">{obj.progress}</span>
                            <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">+{obj.xp} XP</span>
                          </div>
                          <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {obj.label}
                          </div>
                        </div>
                        <button
                          disabled={!obj.done || claimed}
                          onClick={() => {
                            updateWs((p) => ({
                              ...p,
                              daily: { ...p.daily, claimed: [...p.daily.claimed, obj.id] },
                            }))
                            awardXP(obj.xp, 10)
                            notify(`Claimed +${obj.xp} XP!`)
                          }}
                          className={`h-7 rounded-md text-[11px] font-medium transition ${
                            claimed
                              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
                              : obj.done
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-zinc-100 dark:bg-zinc-800/70 text-zinc-400 cursor-not-allowed'
                          }`}
                        >
                          {claimed ? 'Claimed ✓' : obj.done ? 'Claim Reward' : 'In Progress'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Achieved Badges Only */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Achieved Badges ({BADGES.filter((b) => ws.badges.includes(b.id)).length})
                  </div>
                  <button
                    onClick={() => setActiveView('analytics')}
                    className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View all →
                  </button>
                </div>
                {(() => {
                  const earned = BADGES.filter((b) => ws.badges.includes(b.id))
                  if (earned.length === 0) {
                    return (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 text-center text-xs text-zinc-500">
                        No badges unlocked yet — answer your first question to earn <strong>First Spark</strong>.
                      </div>
                    )
                  }
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {earned.map((b) => (
                        <div
                          key={b.id}
                          className="p-3.5 rounded-xl border border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/20 text-center space-y-1.5"
                        >
                          <Award className="w-5 h-5 mx-auto text-blue-600 dark:text-blue-400" />
                          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{b.name}</div>
                          <div className="text-[10px] text-zinc-500">{b.desc}</div>
                        </div>
                      ))}
                    </div>
                  )
                })()}
              </div>
            </>
          )}

          {/* COMPANY MOCK EXAMS */}
          {activeView === 'mock_exam' && (
            <MockExamArena
              reports={mockReports}
              onSaveReport={(report) => {
                setMockReports((prev) => {
                  const next = [report, ...prev].slice(0, 30)
                  try {
                    localStorage.setItem('pq_mock_reports_v1', JSON.stringify(next))
                  } catch {
                    // ignore storage quota errors
                  }
                  return next
                })
                notify(`${report.companyName} mock saved (${report.rawScore}/${report.maxScore})`)
              }}
              onRecordAttempt={(q, selectedIdx, timeTakenMs) => {
                const ok = selectedIdx === q.answer_index
                const qDiff: DifficultyLevel = q.difficulty || 2
                const dayKey = getISTDayKey()
                const attemptRow: QuestionAttempt = {
                  id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  question_id: q.id,
                  category: q.category,
                  tag: q.tag,
                  difficulty: qDiff,
                  prompt: q.prompt,
                  options: q.options,
                  answer_index: q.answer_index,
                  selected_index: selectedIdx,
                  is_correct: ok,
                  time_taken_ms: timeTakenMs,
                  error_type: null,
                  explanation: q.explanation,
                  day_key: dayKey,
                  source: q.source || 'bank',
                  attempted_at: new Date().toISOString(),
                }
                setAttempts((prev) => [attemptRow, ...prev].slice(0, 120))
                updateWs((prev) => {
                  const cs = prev.catStats[q.category] || { a: 0, c: 0 }
                  return {
                    ...prev,
                    totalAns: prev.totalAns + 1,
                    totalCorrect: prev.totalCorrect + (ok ? 1 : 0),
                    catStats: {
                      ...prev.catStats,
                      [q.category]: { a: cs.a + 1, c: cs.c + (ok ? 1 : 0) },
                    },
                  }
                })
              }}
              onOpenCoding={() => setActiveView('coding')}
            />
          )}

          {/* CODING PRACTICE ARENA */}
          {activeView === 'coding' && (
            <CodingArena
              solvedIds={solvedCodingIds}
              onMarkSolved={(problemId) => {
                setSolvedCodingIds((prev) => {
                  if (prev.includes(problemId)) return prev
                  const next = [...prev, problemId]
                  try {
                    localStorage.setItem('pq_coding_solved_v1', JSON.stringify(next))
                  } catch {
                    // ignore storage quota errors
                  }
                  return next
                })
                updateWs((prev) => markActivity(prev, 2))
                notify('All test cases passed! Problem marked solved & streak updated.')
              }}
            />
          )}

          {/* STUDY PLANNER & READINESS */}
          {activeView === 'planner' && (
            <StudyPlanner
              targetDriveDate={profile.target_drive_date}
              onChangeDriveDate={(date) => {
                const updated: UserProfile = { ...profile, target_drive_date: date }
                setProfile(updated)
                if (profile.isDemo) {
                  try {
                    localStorage.setItem('pq_v2_demo_profile', JSON.stringify(updated))
                  } catch {
                    // ignore storage quota errors
                  }
                } else if (isSupabaseConfigured && supabase) {
                  supabase
                    .from('profiles')
                    .update({ target_drive_date: date, updated_at: new Date().toISOString() })
                    .eq('id', profile.id)
                    .then(({ error }) => {
                      if (error) notify(`Could not save drive date: ${error.message}`)
                    })
                }
              }}
              hoursPerDay={studyHoursPerDay}
              onChangeHoursPerDay={(hours) => {
                setStudyHoursPerDay(hours)
                try {
                  localStorage.setItem('pq_study_hours_v1', String(hours))
                } catch {
                  // ignore storage quota errors
                }
              }}
              totalAns={ws.totalAns}
              totalCorrect={ws.totalCorrect}
              catStats={ws.catStats}
              mockReports={mockReports}
              solvedCodingIds={solvedCodingIds}
              streak={ws.streak}
              roadmapDoneCount={ws.roadmapDone.length}
              roadmapTotalCount={DEFAULT_ROADMAP.length}
              completedPlanTaskIds={planDoneIds}
              onTogglePlanTask={(taskId) => {
                setPlanDoneIds((prev) => {
                  const next = prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
                  try {
                    localStorage.setItem('pq_planner_done_v1', JSON.stringify(next))
                  } catch {
                    // ignore storage quota errors
                  }
                  return next
                })
              }}
              onNavigate={(view, cat) => {
                if (view === 'practice' && cat) {
                  startTrack(cat)
                } else {
                  setActiveView(view)
                }
              }}
            />
          )}

          {/* ANALYTICS & BADGES */}
          {activeView === 'analytics' && (
            <div className="space-y-4">
              <ErrorAnalysis
                attempts={attempts}
                adaptiveSummary={adaptiveSummary}
                loading={loadingAttempts}
                onPracticeWeak={(cat) => {
                  const valid = ['quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core'].includes(cat)
                  startTrack((valid ? cat : 'mixed') as QuestionCategory)
                }}
              />

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Category Mastery</h3>
                  <p className="text-xs text-zinc-500">Target: 45% (Week 1) → 70% (Week 4)</p>
                </div>
                <div className="space-y-3">
                  {TRACK_CARDS.map((t) => {
                    const st = ws.catStats[t.id] || { a: 0, c: 0 }
                    const pct = st.a > 0 ? Math.round((st.c / st.a) * 100) : 0
                    return (
                      <div key={t.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-zinc-800 dark:text-zinc-200">{t.title}</span>
                          <span className="font-mono text-zinc-500 tabular-nums">
                            {pct}% ({st.c}/{st.a})
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct >= 70 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Milestones & Badges</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {BADGES.map((b) => {
                    const unlocked = ws.badges.includes(b.id)
                    return (
                      <div
                        key={b.id}
                        className={`p-3.5 rounded-lg border text-center space-y-1.5 ${
                          unlocked
                            ? 'border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/20'
                            : 'border-zinc-200 dark:border-zinc-800 opacity-50'
                        }`}
                      >
                        <Award
                          className={`w-5 h-5 mx-auto ${unlocked ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400'}`}
                        />
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{b.name}</div>
                        <div className="text-[10px] text-zinc-500">{b.desc}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PRACTICE ARENA */}
          {activeView === 'practice' && (
            <div className="space-y-4">
              {activeCompanyDrill ? (
                <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 dark:bg-blue-950/20 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-blue-600 text-white">
                        Company Drill
                      </span>
                      <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                        {activeCompanyDrill.name}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500">
                        · {activeCompanyDrill.tier}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeCompanyDrill.key_focus.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1 rounded-md border ${
                      companyAiLoading
                        ? 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        : companyDrillSource === 'ai-live' || companyDrillSource === 'ai-cached'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        companyAiLoading
                          ? 'bg-blue-500 animate-pulse'
                          : companyDrillSource === 'ai-live' || companyDrillSource === 'ai-cached'
                          ? 'bg-emerald-500'
                          : 'bg-zinc-400'
                      }`} />
                      {companyAiLoading
                        ? 'Syncing Trends…'
                        : companyDrillSource === 'ai-live' || companyDrillSource === 'ai-cached'
                        ? 'AI Trend Set'
                        : 'FY27 Bank'}
                    </span>
                    {activeCompanyDrill.slug === 'wipro' && (
                      <button
                        onClick={() => {
                          setActiveCompanyDrill(null)
                          setSpeakTab('essay')
                          setActiveView('speaking')
                        }}
                        className="h-7 px-3 rounded-md border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 text-[11px] font-medium transition"
                      >
                        20m Essay Guard →
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setActiveCompanyDrill(null)
                        setCompanyDrillQs([])
                        setTestSummary(null)
                        setSelectedOpt(null)
                        setHeldQ(null)
                        setActiveView('companies')
                      }}
                      className="h-7 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 transition"
                    >
                      ← Target Companies
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['mixed', 'quant', 'reasoning', 'grammar', 'vocab', 'corporate', 'core', 'missed'] as QuestionCategory[]).map(
                        (c) => (
                          <button
                            key={c}
                            onClick={() => startTrack(c)}
                            className={`h-7 px-3 rounded-md text-xs font-medium capitalize border transition ${
                              !timedMode && category === c
                                ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                                : 'bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                            }`}
                          >
                            {c === 'core' ? 'Core CS' : c === 'missed' ? `Missed (${ws.missedIds.length})` : c}
                          </button>
                        )
                      )}
                    </div>
                    {timedMode && (
                      <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 tabular-nums">
                        {String(Math.floor(timedSec / 60)).padStart(2, '0')}:{String(timedSec % 60).padStart(2, '0')}
                      </span>
                    )}
                  </div>

              {/* Phase Difficulty Bar (Locked Progression + Auto Daily Set Status) */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono text-zinc-500 mr-1">Phase:</span>
                  {([1, 2, 3, 4] as DifficultyLevel[]).map((lvl) => {
                    const isUnlocked = unlockedPhases.includes(lvl)
                    const isActive = difficulty === lvl
                    const prevLabel = lvl > 1 ? PHASE_META[(lvl - 1) as DifficultyLevel].short : ''
                    return (
                      <button
                        key={lvl}
                        onClick={() => {
                          if (!isUnlocked) {
                            notify(`Locked — complete all questions in ${prevLabel} with ≥ 70% accuracy to unlock`)
                            return
                          }
                          setDifficulty(lvl)
                          setReattemptList(null)
                          setTestSummary(null)
                          setQIdx(0)
                          setSelectedOpt(null)
                          setHeldQ(null)
                        }}
                        title={
                          isUnlocked
                            ? `Target ${PHASE_META[lvl].targetSec}s/Q`
                            : `Locked: complete all ${prevLabel} questions with ≥ 70% accuracy`
                        }
                        className={`h-7 px-2.5 rounded-md text-[11px] font-medium border inline-flex items-center gap-1.5 transition ${
                          isActive
                            ? 'bg-blue-600 text-white border-blue-600'
                            : isUnlocked
                            ? 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                            : 'border-zinc-200/70 dark:border-zinc-800/70 text-zinc-400 dark:text-zinc-600 bg-zinc-50/50 dark:bg-zinc-950/40 cursor-not-allowed opacity-70'
                        }`}
                      >
                        {!isUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                        {PHASE_META[lvl].short}
                      </button>
                    )
                  })}
                </div>
              </div>
                </>
              )}

              {testSummary ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 sm:p-10 text-center space-y-6">
                  {(() => {
                    const pct = testSummary.total > 0 ? Math.round((testSummary.correct / testSummary.total) * 100) : 0
                    const passed = pct >= 70
                    return (
                      <>
                        <div className="space-y-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                            {testSummary.label} · {PHASE_META[testSummary.phase].short}
                          </span>
                          <h3 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                            {testSummary.correct} / {testSummary.total} Correct
                          </h3>
                          <p className={`text-sm font-mono font-semibold ${passed ? 'text-emerald-500' : 'text-amber-500'}`}>
                            {pct}% Accuracy
                          </p>
                        </div>

                        {testSummary.unlockedNext ? (
                          <div className="max-w-md mx-auto rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                            Phase Unlocked: {PHASE_META[testSummary.unlockedNext].short} is now open!
                          </div>
                        ) : testSummary.mode === 'track' && testSummary.phase < 4 && !unlockedPhases.includes((testSummary.phase + 1) as DifficultyLevel) ? (
                          <div className="max-w-md mx-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                            Complete all questions in {PHASE_META[testSummary.phase].short} with <strong>≥ 70% accuracy</strong> to unlock {PHASE_META[(testSummary.phase + 1) as DifficultyLevel].short}.
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                          <button
                            onClick={reattemptCurrentSummary}
                            className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reattempt
                          </button>
                          {testSummary.wrongIds.length > 0 && (
                            <button
                              onClick={() => startTrack('missed')}
                              className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                            >
                              Retry Missed ({testSummary.wrongIds.length})
                            </button>
                          )}
                          {testSummary.unlockedNext && (
                            <button
                              onClick={() => {
                                setDifficulty(testSummary.unlockedNext!)
                                setTestSummary(null)
                                setReattemptList(null)
                                setQIdx(0)
                                setSelectedOpt(null)
                                setHeldQ(null)
                              }}
                              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
                            >
                              Start {PHASE_META[testSummary.unlockedNext].short}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setTestSummary(null)
                              setReattemptList(null)
                              setActiveView('overview')
                            }}
                            className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium text-zinc-500"
                          >
                            Back to Overview
                          </button>
                        </div>
                      </>
                    )
                  })()}
                </div>
              ) : !currentQ ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-10 text-center space-y-3">
                  {category === 'missed' ? (
                    <p className="text-sm text-zinc-500">No missed questions in this bucket. Great job!</p>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        All questions in this track are completed for today
                      </p>
                      <p className="text-xs text-zinc-500">
                        Unlocks at 5:00 AM ({formatUnlockTime(nextUnlockMs ?? msUntilNext5AM(nowTick))} left).
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                        {ws.missedIds.length > 0 && (
                          <button
                            onClick={() => startTrack('missed')}
                            className="h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                          >
                            Retry Missed ({ws.missedIds.length})
                          </button>
                        )}
                        <button
                          onClick={resetTrackCooldown}
                          className="h-8 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Unlock Track Early
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">
                        {currentQ.tag}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                        {PHASE_META[currentQ.difficulty || difficulty].short}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-zinc-400 tabular-nums">
                      {combo >= 2 && <span className="text-amber-500 font-semibold">{combo}x combo</span>}
                      <span>
                        {filteredQs.length > 0 ? `${Math.min(filteredQs.length, (qIdx % filteredQs.length) + 1)} / ${filteredQs.length}` : '0 remaining'}
                      </span>
                    </div>
                  </div>

                  <p className="text-base font-medium leading-relaxed text-zinc-950 dark:text-zinc-50">
                    {currentQ.prompt}
                  </p>

                  <div className="space-y-2">
                    {currentQ.options.map((opt, idx) => {
                      const chosen = selectedOpt === idx
                      const isRight = idx === currentQ.answer_index
                      let cls =
                        'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-zinc-50/50 dark:bg-zinc-950/40'
                      if (selectedOpt !== null) {
                        if (isRight)
                          cls =
                            'border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                        else if (chosen)
                          cls =
                            'border-rose-500/60 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                        else cls = 'border-zinc-200/60 dark:border-zinc-800/60 opacity-50'
                      }
                      return (
                        <button
                          key={idx}
                          onClick={() => answerQuestion(idx)}
                          className={`w-full text-left px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 transition ${cls}`}
                        >
                          <span className="flex items-center gap-3">
                            <span className="kbd">{idx + 1}</span>
                            <span>{opt}</span>
                          </span>
                          {selectedOpt !== null && isRight && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                          {selectedOpt !== null && chosen && !isRight && (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {selectedOpt !== null && (
                    <div className="pt-2 space-y-4">
                      <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-950 dark:text-zinc-50">Explanation</span>
                          {lastAttemptMeta && (
                            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              {lastAttemptMeta.secs}s · target {PHASE_META[currentQ.difficulty || difficulty].targetSec}s
                              {lastAttemptMeta.errorType && (
                                <span className="ml-2 text-rose-500 font-semibold">
                                  · {lastAttemptMeta.errorType.replace('_', ' ')}
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                        <p>{currentQ.explanation}</p>
                        {category !== 'missed' && (
                          <span className="block pt-1 text-[11px] font-mono text-zinc-400">
                            {selectedOpt === currentQ.answer_index
                              ? 'Locked until the 5:00 AM daily reset — attempt saved.'
                              : 'Locked until the 5:00 AM daily reset — saved to Error Track Analysis.'}
                          </span>
                        )}
                      </div>
                      <div className="flex justify-end">
                        <button
                          onClick={nextQuestion}
                          className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-2"
                        >
                          {isLastQuestion ? 'Finish & View Results' : 'Next Question'}{' '}
                          <span className="kbd !bg-blue-500/40 !border-blue-400/50 !text-white">↵</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MATH SPRINT */}
          {activeView === 'sprint' && (
            <div className="max-w-lg mx-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center space-y-6">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-500 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" /> Best: {ws.sprintBest}
                </span>
                <span>Time: {sprintTime}s</span>
                <span>Score: {sprintScore}</span>
              </div>
              {sprintActive ? (
                <div className="space-y-4 py-4">
                  <div className="text-4xl font-mono font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
                    {sprintQ.a} {sprintQ.op} {sprintQ.b}
                  </div>
                  <input
                    ref={sprintInputRef}
                    type="number"
                    value={sprintInput}
                    onChange={(e) => {
                      const val = e.target.value
                      setSprintInput(val)
                      if (Number(val) === sprintQ.ans && val.trim() !== '') {
                        setSprintScore((s) => s + 1)
                        setSprintInput('')
                        playBeep(ws.sound, 659, 0.08, 0.04)
                        makeSprintQ()
                      }
                    }}
                    placeholder="Type answer…"
                    className="w-44 h-12 mx-auto text-center text-2xl font-mono rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-blue-500/40 tabular-nums"
                  />
                </div>
              ) : (
                <div className="py-6 space-y-4">
                  <div className="text-lg font-medium text-zinc-900 dark:text-zinc-100">60-Second Mental Math Drill</div>
                  <p className="text-xs text-zinc-500">
                    Train speed for TCS NQT &amp; Wipro where only an on-screen calculator is allowed.
                  </p>
                  <button
                    onClick={() => {
                      setSprintScore(0)
                      setSprintTime(60)
                      setSprintInput('')
                      makeSprintQ()
                      setSprintActive(true)
                      setTimeout(() => sprintInputRef.current?.focus(), 20)
                    }}
                    className="h-9 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2"
                  >
                    <Play className="w-3.5 h-3.5" /> Start Sprint
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SPEAKING & WIPRO ESSAY GUARD */}
          {activeView === 'speaking' && (
            <div className="space-y-4">
              <div className="flex gap-1.5">
                {[
                  { id: 'jam' as const, label: 'JAM Topics' },
                  { id: 'hr' as const, label: 'HR Interview Prompts' },
                  { id: 'essay' as const, label: 'Wipro 20m Essay' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSpeakTab(tab.id)
                      setTopicIdx(0)
                      if (tab.id === 'essay') setSpeakSec(1200)
                      else setSpeakSec(60)
                    }}
                    className={`h-7 px-3 rounded-md text-xs font-medium border ${
                      speakTab === tab.id
                        ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                        : 'bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400">
                        {speakTab === 'hr' ? 'HR Prompt' : speakTab === 'essay' ? 'Wipro Formal Essay' : 'JAM Topic'}
                      </span>
                      <h3 className="text-base font-medium text-zinc-950 dark:text-zinc-50 mt-0.5">
                        {activePrompt.t}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1">{activePrompt.tip}</p>
                    </div>
                    <button
                      onClick={() => setTopicIdx((i) => i + 1)}
                      className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs shrink-0"
                    >
                      Next Prompt
                    </button>
                  </div>

                  <textarea
                    value={speakText}
                    onChange={(e) => setSpeakText(e.target.value)}
                    rows={8}
                    placeholder="Draft your Wipro 20-minute formal essay or speak with the live filler detector…"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
                    <div className="flex items-center gap-3">
                      <span>Words: <strong>{essayStats.words}</strong></span>
                      <span
                        className={
                          essayStats.words >= 200 && essayStats.words <= 260
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : essayStats.words > 260
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {essayStats.words === 0
                          ? 'Wipro target: 200–260w'
                          : essayStats.words < 200
                          ? `${200 - essayStats.words}w short`
                          : essayStats.words <= 260
                          ? 'In Wipro range ✓'
                          : `${essayStats.words - 260}w over`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span>Fillers: <strong className="text-amber-500">{essayStats.fillers}</strong></span>
                      <span>
                        Contractions:{' '}
                        <strong className={essayStats.contractions > 0 ? 'text-rose-500' : 'text-emerald-500'}>
                          {essayStats.contractions}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                  <div className="text-center py-3 rounded-lg border border-zinc-100 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-950 font-mono text-3xl font-semibold tabular-nums">
                    {String(Math.floor(speakSec / 60)).padStart(2, '0')}:{String(speakSec % 60).padStart(2, '0')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[{ label: '30s', sec: 30 }, { label: '1m JAM', sec: 60 }, { label: '20m', sec: 1200 }].map((p) => (
                      <button
                        key={p.label}
                        onClick={() => { setSpeakSec(p.sec); setSpeakRunning(true) }}
                        className="h-7 rounded-md border border-zinc-200 dark:border-zinc-800 text-[11px] font-medium"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSpeakRunning((r) => !r)}
                      className="flex-1 h-8 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
                    >
                      {speakRunning ? 'Pause' : 'Start'}
                    </button>
                    <button
                      onClick={() => { setSpeakRunning(false); setSpeakSec(60) }}
                      className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-500"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={toggleMic}
                    className={`w-full h-8 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 ${
                      micOn ? 'border-rose-500/50 bg-rose-50 dark:bg-rose-950/30 text-rose-500' : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {micOn ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {micOn ? 'Stop Mic' : 'Start Mic Detector'}
                  </button>

                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/70 space-y-1.5">
                    <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">Evaluation Checklist</div>
                    {[
                      'Clear opening sentence',
                      'Clean structure (Intro → Points → Wrap)',
                      'Calm pace, minimal fillers',
                      'Natural delivery',
                      'No contractions (Wipro essay)',
                    ].map((label, idx) => (
                      <label key={label} className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={evalChecks[idx]}
                          onChange={(e) => {
                            const next = [...evalChecks]
                            next[idx] = e.target.checked
                            setEvalChecks(next)
                          }}
                          className="accent-blue-600"
                        />
                        {label}
                      </label>
                    ))}
                  </div>

                  <button
                    onClick={logSpeaking}
                    className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Log Session (+35 XP)
                  </button>
                </div>
              </div>

              {ws.speakLog.length > 0 && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5">
                  <h3 className="text-sm font-semibold mb-3">Recent Speaking &amp; Essay Log</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[10px] uppercase tracking-wider text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                        <tr>
                          <th className="pb-2">Date</th>
                          <th className="pb-2">Topic</th>
                          <th className="pb-2">Words</th>
                          <th className="pb-2">Fillers</th>
                          <th className="pb-2">Contractions</th>
                          <th className="pb-2">Checklist</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-mono tabular-nums">
                        {ws.speakLog.map((s, i) => (
                          <tr key={i}>
                            <td className="py-2 text-zinc-400">{s.date}</td>
                            <td className="py-2 font-sans text-zinc-800 dark:text-zinc-200">{s.topic}</td>
                            <td className="py-2">{s.words}</td>
                            <td className="py-2 text-amber-500">{s.fillers}</td>
                            <td className="py-2">{s.contractions}</td>
                            <td className="py-2 text-blue-600 dark:text-blue-400">{s.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3-HOUR ROADMAP */}
          {activeView === 'roadmap' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {DEFAULT_ROADMAP.map((task) => {
                  const done = ws.roadmapDone.includes(task.id)
                  return (
                    <button
                      key={task.id}
                      onClick={() =>
                        updateWs((p) => ({
                          ...p,
                          roadmapDone: done ? p.roadmapDone.filter((id) => id !== task.id) : [...p.roadmapDone, task.id],
                        }))
                      }
                      className="w-full text-left px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50 transition"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            done ? 'bg-blue-600 border-blue-600 text-white' : 'border-zinc-300 dark:border-zinc-700'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" strokeWidth={2.5} />}
                        </span>
                        <div>
                          <div className={`text-sm font-medium ${done ? 'line-through text-zinc-400' : 'text-zinc-950 dark:text-zinc-50'}`}>
                            {task.title}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">{task.detail}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400 shrink-0">{task.phase}</span>
                    </button>
                  )
                })}
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Placement Officer Message Template</h3>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(PLACEMENT_OFFICER_MSG)
                      notify('Copied Placement Officer message')
                    }}
                    className="h-7 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <pre className="text-xs font-sans whitespace-pre-wrap text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-950 p-3.5 rounded-lg border border-zinc-200/70 dark:border-zinc-800">
                  {PLACEMENT_OFFICER_MSG}
                </pre>
              </div>
            </div>
          )}

          {/* TARGET COMPANIES */}
          {activeView === 'companies' && (
            <div className="grid md:grid-cols-2 gap-3.5">
              {companies.map((c) => (
                <div
                  key={c.slug}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{c.name}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                        {c.tier}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed">{c.rounds}</p>
                    <div className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300">{c.compensation}</div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/70">
                    <div className="flex flex-wrap gap-1">
                      {c.key_focus.slice(0, 3).map((tag) => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => startCompanyDrill(c)}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                    >
                      Drill →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TECH REPORTS & AI */}
          {activeView === 'trends' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 mt-1.5 sm:mt-0 ${
                      trendsMeta.source === 'live-db'
                        ? 'bg-emerald-500'
                        : trendsMeta.source === 'live-api'
                        ? 'bg-cyan-400'
                        : 'bg-amber-400'
                    }`}
                  />
                  <div className="min-w-0 text-xs">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {trendsMeta.source === 'live-db'
                        ? 'Live Sync · Supabase DB'
                        : trendsMeta.source === 'live-api'
                        ? 'Live Sync · Public Tech & Hiring Feed'
                        : 'Cached Baseline Reports'}
                      {trendsMeta.updatedAt && (
                        <span className="ml-2 font-mono text-[11px] text-zinc-500">
                          Updated {new Date(trendsMeta.updatedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </p>
                    {trendsMeta.error && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 truncate">{trendsMeta.error}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => syncLiveData()}
                  disabled={syncing}
                  className="min-h-[36px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Syncing…' : 'Refresh Live'}
                </button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold">Skill Demand per 1,000 Postings</h3>
                    <p className="text-xs text-zinc-500">NASSCOM India AI/ML Talent Landscape (Dec 2026)</p>
                  </div>
                  <div className="space-y-2.5">
                    {SKILL_DEMAND.map((s) => (
                      <div key={s.name} className="grid grid-cols-[120px_1fr_40px] items-center gap-3 text-xs">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">{s.name}</span>
                        <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.round((s.value / s.max) * 100)}%` }} />
                        </div>
                        <span className="text-right font-mono text-zinc-500 tabular-nums">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold">Top AI-Led Fresher Roles (India)</h3>
                    <p className="text-xs text-zinc-500">foundit Insights Tracker · Share of AI fresher postings</p>
                  </div>
                  <div className="space-y-2.5">
                    {AI_FRESHER_ROLES.map((r) => (
                      <div key={r.role} className="grid grid-cols-[120px_1fr_40px] items-center gap-3 text-xs">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">{r.role}</span>
                        <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.round((r.share / 30) * 100)}%` }} />
                        </div>
                        <span className="text-right font-mono text-zinc-500 tabular-nums">{r.share}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3.5">
                {trends.map((t) => (
                  <div key={t.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">{t.category}</span>
                        {t.metric_value && (
                          <span className="text-[11px] font-mono font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                            {t.metric_value}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-medium text-zinc-950 dark:text-zinc-50">{t.title}</h4>
                      <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">{t.summary}</p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/70">
                      <span className="font-mono">{t.source_name}</span>
                      {t.source_url && (
                        <a href={t.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100">
                          Source <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROFILE */}
          {activeView === 'profile' && (() => {
            const lvl = calcLevel(ws.xp)
            const pct = Math.min(100, Math.round((lvl.rem / lvl.need) * 100))
            const initials = (profile.display_name || 'PQ')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((s) => s[0].toUpperCase())
              .join('')
            return (
              <div className="space-y-4">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-semibold text-lg flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                        {profile.display_name}
                      </h2>
                      <div className="flex items-center gap-3 text-xs text-zinc-500 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {profile.email}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" /> {profile.college || 'SNIST, Hyderabad'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="sm:w-56 space-y-1.5 shrink-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{lvl.rank}</span>
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">Lv {lvl.level}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400 tabular-nums">
                      <span>{lvl.rem} / {lvl.need} XP</span>
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border ${
                        isSupabaseConfigured && !profile.isDemo
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isSupabaseConfigured && !profile.isDemo ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        {isSupabaseConfigured && !profile.isDemo ? 'Supabase Synced' : 'Local Preview'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Total XP', value: ws.xp.toLocaleString() },
                    { label: 'Credits', value: ws.credits.toLocaleString() },
                    { label: 'Streak', value: `${ws.streak} d` },
                    { label: 'Solved', value: ws.totalAns.toLocaleString() },
                    { label: 'Accuracy', value: `${accuracy}%` },
                    { label: 'Badges', value: `${ws.badges.length}/${BADGES.length}` },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4"
                    >
                      <div className="text-[11px] text-zinc-500">{stat.label}</div>
                      <div className="text-lg font-semibold font-mono tabular-nums text-zinc-950 dark:text-zinc-50 mt-1">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid md:grid-cols-[1.5fr_1fr] gap-4">
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-sm font-semibold">Edit Profile</h3>
                      <p className="text-xs text-zinc-500">Update your display details and campus drive countdown date.</p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs font-medium block mb-1">Display Name</span>
                        <input
                          type="text"
                          value={profName}
                          onChange={(e) => setProfName(e.target.value)}
                          placeholder="Aarav Sharma"
                          className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium block mb-1">Target Drive Date</span>
                        <input
                          type="date"
                          value={profDate}
                          onChange={(e) => setProfDate(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="text-xs font-medium block mb-1">College / University</span>
                      <input
                        type="text"
                        value={profCollege}
                        onChange={(e) => setProfCollege(e.target.value)}
                        placeholder="e.g., ABC Institute of Technology, City"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                    </label>
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-[11px] font-mono text-zinc-400">
                        {daysLeft} days until target drive
                      </span>
                      <button
                        type="submit"
                        disabled={savingProf}
                        className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingProf ? 'Saving…' : 'Save Profile'}
                      </button>
                    </div>
                  </form>

                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Account</h3>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        {isSupabaseConfigured && !profile.isDemo
                          ? 'Signed in with Supabase. Your display name, college, and target drive date sync to your cloud profile.'
                          : 'Running in Local Preview mode. Profile edits save locally in this browser.'}
                      </p>
                      <div className="pt-2 space-y-1.5 text-xs text-zinc-500">
                        <div className="flex items-center justify-between">
                          <span>Best Combo</span>
                          <span className="font-mono text-zinc-900 dark:text-zinc-100">{ws.bestCombo}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Math Sprint Best</span>
                          <span className="font-mono text-zinc-900 dark:text-zinc-100">{ws.sprintBest}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Roadmap Done</span>
                          <span className="font-mono text-zinc-900 dark:text-zinc-100">{ws.roadmapDone.length}/{DEFAULT_ROADMAP.length}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="w-full h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-rose-500/40 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium text-rose-600 dark:text-rose-400 inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              </div>
            )
          })()}

          {/* REMINDERS & BACKUP */}
          {activeView === 'settings' && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold">Daily Reminder</h3>
                  <p className="text-xs text-zinc-500">Alerts you if today&apos;s question target isn&apos;t finished.</p>
                </div>
                <div className="space-y-3 max-w-xs">
                  <label className="block">
                    <span className="text-xs font-medium block mb-1">Daily Goal (questions)</span>
                    <input
                      type="number"
                      min={3}
                      max={100}
                      value={ws.dailyGoal}
                      onChange={(e) => updateWs((p) => ({ ...p, dailyGoal: Math.max(3, Number(e.target.value) || 15) }))}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium block mb-1">Reminder Time</span>
                    <input
                      type="time"
                      value={ws.reminderTime}
                      onChange={(e) => updateWs((p) => ({ ...p, reminderTime: e.target.value }))}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ws.reminderEnabled}
                      onChange={(e) => updateWs((p) => ({ ...p, reminderEnabled: e.target.checked }))}
                      className="accent-blue-600"
                    />
                    Enable reminder banner &amp; browser alerts
                  </label>
                  <button
                    onClick={() => notify(`Preferences saved (Goal: ${ws.dailyGoal} Qs at ${ws.reminderTime})`)}
                    className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Save Preferences
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">Backup &amp; Restore</h3>
                  <p className="text-xs text-zinc-500">Export or restore all XP, streaks, badges, logs &amp; checklist data as JSON.</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={exportBackup}
                      className="h-8 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Backup (.json)
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" /> Import Backup
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) importBackup(f)
                      }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                  <h4 className="text-xs font-semibold text-rose-600 dark:text-rose-400">Reset Workspace</h4>
                  <p className="text-xs text-zinc-500">Clears all local XP, streaks, missed questions, and checklist progress.</p>
                  <button
                    onClick={() => {
                      if (window.confirm('Reset all local Placement Quest v2 progress?')) {
                        setWs(defaultWorkspace())
                        notify('Workspace reset')
                      }
                    }}
                    className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Reset All Progress
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveView}
        onToggleTheme={toggleTheme}
        onSync={syncLiveData}
        onSignOut={handleSignOut}
        isDark={isDark}
      />

      {recoveryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">Set a new password</h3>
              <p className="text-xs text-zinc-500 mt-1">Enter your new password (at least 6 characters) to finish recovery.</p>
            </div>
            {recoveryMsg && (
              <div className={`text-xs px-3 py-2 rounded-lg border ${
                recoveryMsg.type === 'error'
                  ? 'border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                  : 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
              }`}>
                {recoveryMsg.text}
              </div>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!supabase) return
                setRecoveryMsg(null)
                setRecoveryLoading(true)
                try {
                  const { error } = await supabase.auth.updateUser({ password: newPassword })
                  if (error) throw error
                  setRecoveryMsg({ type: 'success', text: 'Password updated! You can now continue.' })
                  setTimeout(() => {
                    setRecoveryOpen(false)
                    setNewPassword('')
                  }, 1000)
                } catch (err: any) {
                  setRecoveryMsg({ type: 'error', text: err?.message || 'Could not update password.' })
                } finally {
                  setRecoveryLoading(false)
                }
              }}
              className="space-y-3"
            >
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecoveryOpen(false)}
                  className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium"
                >
                  {recoveryLoading ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-lg text-xs font-medium text-zinc-900 dark:text-zinc-100">
          {toast}
        </div>
      )}
    </div>
  )
}
