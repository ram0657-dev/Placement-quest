import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  LayoutDashboard,
  BarChart3,
  Target,
  Timer,
  Mic,
  Building2,
  TrendingUp,
  CheckSquare,
  User,
  Settings,
  Moon,
  Sun,
  RefreshCw,
  LogOut,
  CornerDownLeft,
  FileCheck2,
  Code2,
  CalendarDays,
} from 'lucide-react'
import type { ViewId } from '../types'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onNavigate: (view: ViewId) => void
  onToggleTheme: () => void
  onSync: () => void
  onSignOut: () => void
  isDark: boolean
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigate,
  onToggleTheme,
  onSync,
  onSignOut,
  isDark,
}) => {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo(
    () => [
      { id: 'overview', group: 'Navigate', label: 'Go to Dashboard', icon: LayoutDashboard, run: () => onNavigate('overview') },
      { id: 'analytics', group: 'Navigate', label: 'Open Analytics, Heatmap & Badges', icon: BarChart3, run: () => onNavigate('analytics') },
      { id: 'practice', group: 'Navigate', label: 'Open Practice Arena', icon: Target, run: () => onNavigate('practice') },
      { id: 'mock_exam', group: 'Navigate', label: 'Open Company Mock Examinations', icon: FileCheck2, run: () => onNavigate('mock_exam') },
      { id: 'coding', group: 'Navigate', label: 'Open Coding Practice Arena', icon: Code2, run: () => onNavigate('coding') },
      { id: 'sprint', group: 'Navigate', label: 'Start 60s Mental Math Sprint', icon: Timer, run: () => onNavigate('sprint') },
      { id: 'speaking', group: 'Navigate', label: 'Open Speaking & Wipro Essay Guard', icon: Mic, run: () => onNavigate('speaking') },
      { id: 'planner', group: 'Navigate', label: 'Open Study Planner & Readiness', icon: CalendarDays, run: () => onNavigate('planner') },
      { id: 'roadmap', group: 'Navigate', label: 'Open 3-Hour Roadmap', icon: CheckSquare, run: () => onNavigate('roadmap') },
      { id: 'companies', group: 'Navigate', label: 'View 2026–27 Target Companies', icon: Building2, run: () => onNavigate('companies') },
      { id: 'trends', group: 'Navigate', label: 'View Tech Reports & AI Trends', icon: TrendingUp, run: () => onNavigate('trends') },
      { id: 'profile', group: 'Navigate', label: 'Open Profile & Drive Target', icon: User, run: () => onNavigate('profile') },
      { id: 'settings', group: 'Navigate', label: 'Open Reminders & JSON Backup', icon: Settings, run: () => onNavigate('settings') },
      { id: 'theme', group: 'Actions', label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode', icon: isDark ? Sun : Moon, run: onToggleTheme },
      { id: 'sync', group: 'Actions', label: 'Sync Live Placement Data Now', icon: RefreshCw, run: onSync },
      { id: 'logout', group: 'Account', label: 'Sign Out', icon: LogOut, run: onSignOut },
    ],
    [isDark, onNavigate, onSignOut, onSync, onToggleTheme]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    )
  }, [commands, query])

  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null
      setQuery('')
      setIndex(0)
      setTimeout(() => inputRef.current?.focus(), 10)
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus()
      previousFocusRef.current = null
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setIndex((prev) => (prev + 1) % Math.max(1, filtered.length))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setIndex((prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length))
      } else if (e.key === 'Enter' && filtered[index]) {
        e.preventDefault()
        filtered[index].run()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [filtered, index, onClose, open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-3 sm:px-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-[520px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-zinc-100 dark:border-zinc-800/80">
          <Search className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            aria-label="Search commands or jump to a view"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIndex(0)
            }}
            placeholder="Type a command or jump to a view..."
            className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="kbd hover:border-zinc-400"
          >
            ESC
          </button>
        </div>

        <div role="listbox" aria-label="Available commands" className="max-h-[60vh] sm:max-h-[340px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-600 dark:text-zinc-400">No matching commands.</div>
          ) : (
            filtered.map((item, i) => {
              const Icon = item.icon
              const active = i === index
              return (
                <button
                  key={item.id}
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => {
                    item.run()
                    onClose()
                  }}
                  className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-lg text-sm transition ${
                    active
                      ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-zinc-50'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 opacity-80 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {active ? (
                    <CornerDownLeft className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0 ml-2">{item.group}</span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
