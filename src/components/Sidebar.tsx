import React from 'react'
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
} from 'lucide-react'
import { calcLevel } from '../data/seed'
import type { UserProfile, ViewId } from '../types'

interface SidebarProps {
  activeView: ViewId
  onSelect: (view: ViewId) => void
  collapsed: boolean
  onToggleCollapse: () => void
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

  return (
    <aside
      className={`shrink-0 h-screen sticky top-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#09090b] flex flex-col transition-all duration-200 ${
        collapsed ? 'w-[64px]' : 'w-[240px]'
      }`}
    >
      {/* Top workspace header */}
      <div className="px-3 py-2.5 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" strokeWidth={2} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[13px] font-semibold tracking-tight truncate text-zinc-950 dark:text-zinc-50">
                Placement Quest
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                <span className={`w-1.5 h-1.5 rounded-full ${isLiveDb ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {isLiveDb ? 'Live Realtime DB' : 'v2 · Local Preview'}
              </div>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 transition"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Cmd+K trigger */}
      <div className="px-2.5 pt-2.5">
        <button
          onClick={onOpenPalette}
          className={`w-full h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-zinc-50 dark:hover:bg-zinc-900/90 text-xs text-zinc-500 flex items-center ${
            collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
          } transition`}
          title="Command Palette (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            {!collapsed && <span>Search…</span>}
          </span>
          {!collapsed && <span className="kbd">⌘K</span>}
        </button>
      </div>

      {/* Nav sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3.5">
        {sections.map((section) => (
          <div key={section}>
            {!collapsed && (
              <div className="px-2 mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                {section}
              </div>
            )}
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
                const Icon = item.icon
                const active = activeView === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`relative w-full h-8 rounded-lg flex items-center gap-2.5 text-[13px] transition ${
                      collapsed ? 'justify-center px-0' : 'px-2.5'
                    } ${
                      active
                        ? 'bg-zinc-200/70 dark:bg-zinc-800/80 text-zinc-950 dark:text-zinc-50 font-medium'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-blue-600" />
                    )}
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom rank card + controls */}
      <div className="p-2.5 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
        {collapsed && (
          <button
            onClick={onToggleCollapse}
            title="Expand sidebar"
            className="w-full h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        {!collapsed && (
          <button
            onClick={() => onSelect('profile')}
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
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
              <span>{lvl.rem} / {lvl.need} XP</span>
              <span>{credits} credits</span>
            </div>
          </button>
        )}

        <div className={`flex items-center ${collapsed ? 'flex-col gap-1.5' : 'justify-between px-1'}`}>
          <button
            onClick={onToggleTheme}
            title="Toggle theme"
            className="h-7 px-2 rounded-md text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 inline-flex items-center gap-1.5 transition"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {!collapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
          </button>
          <button
            onClick={onSignOut}
            title="Sign out"
            className="h-7 px-2 rounded-md text-xs text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 inline-flex items-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!collapsed && <span className="truncate max-w-[70px]">{profile.display_name.split(' ')[0]}</span>}
          </button>
        </div>
      </div>
    </aside>
  )
}
