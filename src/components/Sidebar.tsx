import React, { useEffect } from 'react'
import { PanelLeftClose, PanelLeftOpen, Sun, Moon, LogOut, Search, X } from 'lucide-react'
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

const NAV_ITEMS: { id: ViewId; label: string; short: string; section: string }[] = [
  { id: 'overview', label: 'Dashboard', short: 'D', section: 'Overview' },
  { id: 'analytics', label: 'Analytics & Badges', short: 'A', section: 'Overview' },
  { id: 'practice', label: 'Practice Arena', short: 'P', section: 'Practice' },
  { id: 'mock_exam', label: 'Company Mocks', short: 'M', section: 'Practice' },
  { id: 'coding', label: 'Coding Arena', short: 'C', section: 'Practice' },
  { id: 'sprint', label: 'Math Sprint', short: 'S', section: 'Practice' },
  { id: 'speaking', label: 'Speaking & Essay', short: 'E', section: 'Practice' },
  { id: 'planner', label: 'Study Planner', short: 'PL', section: 'Plan' },
  { id: 'roadmap', label: '3-Hour Roadmap', short: 'R', section: 'Plan' },
  { id: 'companies', label: 'Target Companies', short: 'TC', section: 'Plan' },
  { id: 'trends', label: 'Tech Reports & AI', short: 'T', section: 'Plan' },
  { id: 'profile', label: 'Profile', short: 'PR', section: 'System' },
  { id: 'settings', label: 'Settings', short: 'ST', section: 'System' },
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
        <div className="px-4 h-14 flex items-center justify-between border-b border-line shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-[13px] h-[13px] border border-brand rotate-45 relative inline-block shrink-0" aria-hidden="true">
              <span className="absolute inset-[3px] bg-brand block" />
            </span>
            {!isCollapsed && (
              <span className="text-[12.5px] font-medium tracking-tight truncate text-ink-primary">
                Placement Quest
              </span>
            )}
          </div>
          {isMobile && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="btn-secondary h-8 w-8 inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="h-7 w-7 rounded inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated"
            >
              {isCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <div className="px-3 py-2.5 border-b border-line shrink-0">
          <button
            type="button"
            onClick={onOpenPalette}
            className={`w-full h-8 px-2.5 rounded border border-line bg-surface-secondary hover:bg-surface-elevated text-[11px] text-ink-secondary flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Search className="w-3 h-3" aria-hidden="true" />
              {!isCollapsed && <span>Jump anywhere</span>}
            </span>
            {!isCollapsed && <kbd className="kbd">⌘K</kbd>}
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto py-2.5 px-2 space-y-3.5">
          {sections.map((section) => {
            const items = NAV_ITEMS.filter((it) => it.section === section)
            return (
              <div key={section}>
                {!isCollapsed && (
                  <div className="px-2.5 mb-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-secondary">
                    {section}
                  </div>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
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
                        className={`w-full flex items-center ${
                          isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                        } py-1.5 rounded text-[12px] transition-colors ${
                          active
                            ? 'bg-surface-elevated text-ink-primary font-medium shadow-[inset_2px_0_0_var(--accent-primary)]'
                            : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated/60'
                        }`}
                      >
                        <span className="truncate">{isCollapsed ? item.short : item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="border-t border-line p-3 space-y-2.5 shrink-0">
          {!isCollapsed && (
            <div className="font-mono text-[10px] text-ink-secondary space-y-1">
              <div className="flex justify-between">
                <span>SYNC</span>
                <span className={isLiveDb ? 'text-status-success' : 'text-brand'}>
                  {isLiveDb ? 'LIVE' : 'LOCAL'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>LEVEL {lvl.level}</span>
                <span className="text-ink-primary">{xp} XP · {credits} CR</span>
              </div>
              <div className="truncate text-ink-primary pt-1 border-t border-line">
                {profile.display_name}
              </div>
            </div>
          )}

          <div className={`flex items-center gap-1.5 ${isCollapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
              className="btn-secondary flex-1 h-8 inline-flex items-center justify-center gap-1.5 text-[11px]"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {!isCollapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="btn-secondary h-8 w-8 inline-flex items-center justify-center text-ink-secondary hover:text-status-error shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <aside
        className={`hidden lg:flex flex-col border-r border-line bg-surface-bg shrink-0 transition-[width] duration-150 ${
          collapsed ? 'w-14' : 'w-[208px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/55 flex" onClick={onCloseMobile}>
          <aside
            className="w-[min(82vw,260px)] h-full bg-surface-bg border-r border-line flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
