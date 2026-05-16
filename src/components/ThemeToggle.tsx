/**
 * ThemeToggle Component
 * Task 9.7: Create ThemeToggle component
 */

import { Sun, Moon, Monitor } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Theme } from '@/types'
import { useSettingsStore } from '@/store/settingsStore'

interface ThemeToggleProps {
  variant?: 'icon' | 'buttons' | 'dropdown'
}

const THEMES: { value: Theme; icon: typeof Sun; labelKey: string }[] = [
  { value: 'light', icon: Sun, labelKey: 'settings.appearance.themeOptions.light' },
  { value: 'dark', icon: Moon, labelKey: 'settings.appearance.themeOptions.dark' },
  { value: 'system', icon: Monitor, labelKey: 'settings.appearance.themeOptions.system' },
]

export function ThemeToggle({ variant = 'buttons' }: ThemeToggleProps) {
  const { t } = useTranslation()
  const theme = useSettingsStore((s) => s.settings.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  // Icon toggle - cycles through themes
  if (variant === 'icon') {
    const currentIndex = THEMES.findIndex((t) => t.value === theme)
    const nextTheme = THEMES[(currentIndex + 1) % THEMES.length]
    const CurrentIcon = THEMES[currentIndex]?.icon || Sun

    return (
      <button
        onClick={() => setTheme(nextTheme.value)}
        className="
          p-2 rounded-lg
          text-gray-500 dark:text-gray-400
          hover:bg-gray-100 dark:hover:bg-gray-800
          hover:text-gray-700 dark:hover:text-gray-300
          transition-colors
        "
        title={t(THEMES[currentIndex]?.labelKey || '')}
      >
        <CurrentIcon className="w-5 h-5" />
      </button>
    )
  }

  // Dropdown variant
  if (variant === 'dropdown') {
    return (
      <select
        value={theme}
        onChange={(e) => setTheme(e.target.value as Theme)}
        className="
          px-3 py-2 rounded-lg text-sm
          border border-gray-200 dark:border-gray-700
          bg-white dark:bg-gray-800
          text-gray-900 dark:text-gray-100
          focus:border-primary-500 focus:ring-1 focus:ring-primary-500
        "
      >
        {THEMES.map((theme) => (
          <option key={theme.value} value={theme.value}>
            {t(theme.labelKey)}
          </option>
        ))}
      </select>
    )
  }

  // Buttons variant (default)
  return (
    <div className="flex gap-2">
      {THEMES.map((themeOption) => {
        const Icon = themeOption.icon
        const isActive = theme === themeOption.value
        return (
          <button
            key={themeOption.value}
            type="button"
            onClick={() => setTheme(themeOption.value)}
            className={`
              flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg
              text-sm font-medium border transition-all
              ${
                isActive
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
              }
            `}
          >
            <Icon className="w-4 h-4" />
            {t(themeOption.labelKey)}
          </button>
        )
      })}
    </div>
  )
}

export default ThemeToggle
