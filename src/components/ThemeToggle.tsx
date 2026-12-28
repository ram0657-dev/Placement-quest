import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme'

interface ThemeToggleProps {
  className?: string
  showLabel?: boolean
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-secondary hover:bg-surface-elevated text-ink-secondary hover:text-ink-primary transition-colors ${
        showLabel ? 'h-9 px-3 text-xs font-medium' : 'h-9 w-9'
      } ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  )
}
