import React, { useEffect } from 'react'
import {
  Compass,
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
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  Search,
  FileCheck2,
  Code2,
  CalendarDays,
  X,
} from 'lucide-react'
import { calcLevel } from '../data/seed'
import type { UserProfile, ViewId } from '../types'

interface SidebarProps {
  activeView: ViewId
  onSelect: (view: ViewId) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen?: boolean
  onCloseMobile?: () => void
  isDark: boolean
  onToggleTheme: () => void
  onOpenPalette: () => void
  onSignOut: () => void
  profile: UserProfile
  xp: number
  credits: number
  isLiveDb: boolean
}

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ComponentType<any>; section: string }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
  { id: 'analytics', label: 'Analytics & Badges', icon: BarChart3, section: 'Overview' },
  { id: 'practice', label: 'Practice Arena', icon: Target, section: 'Practice' },
  { id: 'mock_exam', label: 'Company Mocks', icon: FileCheck2, section: 'Practice' },
  { id: 'coding', label: 'Coding Arena', icon: Code2, section: 'Practice' },
  { id: 'sprint', label: 'Mental Math Sprint', icon: Timer, section: 'Practice' },
  { id: 'speaking', label: 'Speaking & Essay', icon: Mic, section: 'Practice' },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays, section: 'Drive Plan' },
  { id: 'roadmap', label: '3-Hour Roadmap', icon: CheckSquare, section: 'Drive Plan' },
  { id: 'companies', label: 'Target Companies', icon: Building2, section: 'Drive Plan' },
  { id: 'trends', label: 'Tech Reports & AI', icon: TrendingUp, section: 'Drive Plan' },
  { id: 'profile', label: 'Profile', icon: User, section: 'System' },
  { id: 'settings', label: 'Reminders & Backup', icon: Settings, section: 'System' },
]

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  isDark,
  onToggleTheme,
  onOpenPalette,
  onSignOut,
  profile,
  xp,
  credits,
  isLiveDb,
}) => {
  const sections = ['Overview', 'Practice', 'Drive Plan', 'System']
  const lvl = calcLevel(xp)
  const pct = Math.min(100, Math.round((lvl.rem / lvl.need) * 100))

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen || !onCloseMobile) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen, onCloseMobile])

  const renderContent = (isMobile: boolean) => {
    const isCollapsed = isMobile ? false : collapsed
    return (
      <>
        {/* Top workspace header */}
        <div className="px-3 py-2.5 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#6366F1] to-[#22D3EE] text-[#080C14] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="font-display text-[13px] font-semibold tracking-tight truncate text-zinc-950 dark:text-[#F1F5F9]">
                  Placement Quest
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-600 dark:text-[#94A3B8]">
                  <span className={`w-1.5 h-1.5 rounded-full ${isLiveDb ? 'bg-[#34D399]' : 'bg-[#FBBF24]'}`} />
                  {isLiveDb ? 'Live Realtime DB' : 'v2 · Local Preview'}
                </div>
              </div>
            )}
          </div>
          {isMobile && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="min-h-[36px] min-w-[36px] rounded-md flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 transition"
              >
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {/* Cmd+K trigger */}
        <div className="px-2.5 pt-2.5">
          <button
            type="button"
            onClick={() => {
              if (isMobile && onCloseMobile) onCloseMobile()
              onOpenPalette()
            }}
            className={`w-full min-h-[38px] lg:min-h-[32px] h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900/90 text-xs text-zinc-600 dark:text-zinc-400 flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'
            } transition`}
            aria-label="Open search and command palette"
            title="Command Palette (Ctrl+K)"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              {!isCollapsed && <span>Search…</span>}
            </span>
            {!isCollapsed && <span className="kbd">⌘K</span>}
          </button>
        </div>

        {/* Nav sections */}
        <nav aria-label={isMobile ? 'Mobile navigation' : 'Main navigation'} className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3.5">
          {sections.map((section) => (
            <div key={section}>
              {!isCollapsed && (
                <div className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {section}
                </div>
              )}
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
                  const Icon = item.icon
                  const active = activeView === item.id
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        onSelect(item.id)
                        if (isMobile && onCloseMobile) onCloseMobile()
                      }}
                      aria-current={active ? 'page' : undefined}
                      title={isCollapsed ? item.label : undefined}
                      className={`relative w-full ${
                        isMobile ? 'min-h-[42px]' : 'h-8'
                      } rounded-lg flex items-center gap-2.5 text-[13px] transition ${
                        isCollapsed ? 'justify-center px-0' : 'px-2.5'
                      } ${
                        active
                          ? 'bg-zinc-200/80 dark:bg-zinc-800/90 text-zinc-950 dark:text-zinc-50 font-medium'
                          : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-50'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-blue-600" aria-hidden="true" />
                      )}
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom rank card + controls */}
        <div className="p-2.5 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
          {!isMobile && isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="w-full h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          {!isCollapsed && (
            <button
              type="button"
              onClick={() => {
                onSelect('profile')
                if (isMobile && onCloseMobile) onCloseMobile()
              }}
              title="Open Profile"
              className="w-full text-left rounded-lg p-2.5 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{lvl.rank}</span>
                <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">Lv {lvl.level}</span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                <span>{lvl.rem} / {lvl.need} XP</span>
                <span>{credits} credits</span>
              </div>
            </button>
          )}

          <div className={`flex items-center ${isCollapsed ? 'flex-col gap-1.5' : 'justify-between px-1'}`}>
            <button
              type="button"
              onClick={onToggleTheme}
              title="Toggle theme"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[36px] lg:min-h-0 h-7 px-2 rounded-md text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 inline-flex items-center gap-1.5 transition"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
              {!isCollapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="min-h-[36px] lg:min-h-0 h-7 px-2 rounded-md text-xs text-zinc-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              {!isCollapsed && <span className="truncate max-w-[70px]">{profile.display_name.split(' ')[0]}</span>}
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      {/* Desktop sticky sidebar */}
      <aside
        className={`hidden lg:flex shrink-0 h-screen sticky top-0 border-r border-zinc-200 dark:border-slate-800/80 bg-[#fafafa] dark:bg-[#0B111E] flex-col transition-all duration-200 ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#080C14]/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[min(82vw,280px)] h-full bg-[#fafafa] dark:bg-[#0B111E] border-r border-zinc-200 dark:border-slate-800 flex flex-col shadow-2xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
