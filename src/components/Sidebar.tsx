import React, { useEffect } from 'react'
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckSquare,
  Code2,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Mic,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  Target,
  Timer,
  TrendingUp,
  User,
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

const NAV_ITEMS: {
  id: ViewId
  label: string
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
  section: string
}[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
  { id: 'analytics', label: 'Analytics & Badges', icon: BarChart3, section: 'Overview' },
  { id: 'practice', label: 'Practice Arena', icon: Target, section: 'Practice' },
  { id: 'mock_exam', label: 'Company Mocks', icon: FileCheck2, section: 'Practice' },
  { id: 'coding', label: 'Coding Arena', icon: Code2, section: 'Practice' },
  { id: 'sprint', label: 'Math Sprint', icon: Timer, section: 'Practice' },
  { id: 'speaking', label: 'Speaking & Essay', icon: Mic, section: 'Practice' },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays, section: 'Plan' },
  { id: 'roadmap', label: '3-Hour Roadmap', icon: CheckSquare, section: 'Plan' },
  { id: 'companies', label: 'Target Companies', icon: Building2, section: 'Plan' },
  { id: 'trends', label: 'Tech Reports & AI', icon: TrendingUp, section: 'Plan' },
  { id: 'profile', label: 'Profile', icon: User, section: 'System' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'System' },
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
  const sections = ['Overview', 'Practice', 'Plan', 'System']
  const lvl = calcLevel(xp)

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
        {/* Top Brand Row */}
        <div className="px-4 h-14 flex items-center justify-between border-b border-line bg-surface-sidebar shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-[14px] h-[14px] border border-brand rotate-45 relative inline-block shrink-0"
              aria-hidden="true"
            >
              <span className="absolute inset-[3px] bg-brand block" />
            </span>
            {!isCollapsed && (
              <span className="text-[13px] font-semibold tracking-tight truncate text-ink-primary">
                Placement Quest
              </span>
            )}
          </div>
          {isMobile && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="h-8 w-8 rounded border border-line bg-surface-elevated inline-flex items-center justify-center text-ink-primary hover:bg-surface-hover transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="h-7 w-7 rounded inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-surface-hover transition-colors"
            >
              {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Command Jump Button */}
        <div className="px-3 py-3 border-b border-line shrink-0">
          <button
            type="button"
            onClick={onOpenPalette}
            className={`w-full h-9 px-3 rounded border border-line bg-surface-elevated hover:bg-surface-hover text-[12px] text-ink-secondary hover:text-ink-primary flex items-center transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'justify-between'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
              {!isCollapsed && <span>Search…</span>}
            </span>
            {!isCollapsed && <kbd className="kbd">⌘K</kbd>}
          </button>
        </div>

        {/* Categorized Navigation with Icons & Visible Horizontal Dividers */}
        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto py-2 px-2">
          {sections.map((section, sIdx) => {
            const items = NAV_ITEMS.filter((it) => it.section === section)
            return (
              <div
                key={section}
                className={sIdx > 0 ? 'mt-3 pt-3 border-t border-line' : ''}
              >
                {!isCollapsed && (
                  <div className="px-3 mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-secondary">
                    {section}
                  </div>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon
                    const active = activeView === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelect(item.id)
                          if (isMobile && onCloseMobile) onCloseMobile()
                        }}
                        aria-current={active ? 'page' : undefined}
                        title={isCollapsed ? item.label : undefined}
                        className={`w-full min-h-[38px] flex items-center ${
                          isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                        } rounded text-[13px] transition-colors ${
                          active
                            ? 'bg-brand-muted text-ink-primary font-medium shadow-[inset_3px_0_0_var(--accent-primary)]'
                            : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-hover'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-brand' : 'text-ink-secondary'
                          }`}
                          aria-hidden="true"
                        />
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Bottom Status & Actions */}
        <div className="border-t border-line bg-surface-sidebar p-3 space-y-2.5 shrink-0">
          {!isCollapsed && (
            <div className="font-mono text-[10.5px] text-ink-secondary space-y-1.5">
              <div className="flex justify-between items-center">
                <span>SYNC</span>
                <span className={`inline-flex items-center gap-1.5 ${isLiveDb ? 'text-status-success' : 'text-brand'}`}>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isLiveDb ? 'bg-status-success' : 'bg-brand'}`}
                    aria-hidden="true"
                  />
                  {isLiveDb ? 'LIVE DB' : 'LOCAL'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>LEVEL {lvl.level}</span>
                <span className="text-ink-primary tabular-nums">{xp} XP · {credits} CR</span>
              </div>
              <div className="truncate text-ink-primary pt-1.5 border-t border-line font-sans text-xs font-medium">
                {profile.display_name}
              </div>
            </div>
          )}

          <div className={`flex items-center gap-1.5 ${isCollapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              className="btn-secondary flex-1 h-9 inline-flex items-center justify-center gap-1.5 text-xs font-medium"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
              {!isCollapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="btn-secondary h-9 w-9 inline-flex items-center justify-center text-ink-secondary hover:text-status-error shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <aside
        className={`hidden lg:flex flex-col border-r border-line bg-surface-sidebar shrink-0 transition-[width] duration-150 ${
          collapsed ? 'w-16' : 'w-[228px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/60 flex" onClick={onCloseMobile}>
          <aside
            className="w-[min(84vw,272px)] h-full bg-surface-sidebar border-r border-line flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
