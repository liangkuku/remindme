/**
 * useTheme Hook
 * Task 12.2: Implement useTheme hook (watch system preference)
 * Task 12.3: Apply theme class to root element based on settings
 */

import { useEffect, useState, useCallback } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import type { Theme } from '@/types'

export interface UseThemeReturn {
  /** Current theme setting ('light' | 'dark' | 'system') */
  theme: Theme
  /** Resolved theme ('light' | 'dark') - what is actually displayed */
  resolvedTheme: 'light' | 'dark'
  /** Set the theme */
  setTheme: (theme: Theme) => Promise<void>
  /** Whether the system prefers dark mode */
  systemPrefersDark: boolean
  /** Whether the theme has been hydrated from storage */
  isHydrated: boolean
}

/**
 * Hook for managing theme with system preference support
 * - Watches prefers-color-scheme media query
 * - Applies 'dark' class to document root
 * - Persists preference to storage
 */
export function useTheme(): UseThemeReturn {
  const theme = useSettingsStore((s) => s.settings.theme)
  const setThemeStore = useSettingsStore((s) => s.setTheme)
  const hydrated = useSettingsStore((s) => s.hydrated)

  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  )

  // Calculate resolved theme
  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme

  // Watch system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches)
    }

    // Modern browsers
    mediaQuery.addEventListener('change', handleChange)

    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement

    if (resolvedTheme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }

    // Also update meta theme-color for browser chrome
    const metaThemeColor = document.querySelector('meta[name="theme-color"]')
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        'content',
        resolvedTheme === 'dark' ? '#111827' : '#ffffff'
      )
    }
  }, [resolvedTheme])

  // Set theme wrapper
  const setTheme = useCallback(
    async (newTheme: Theme) => {
      await setThemeStore(newTheme)
    },
    [setThemeStore]
  )

  return {
    theme,
    resolvedTheme,
    setTheme,
    systemPrefersDark,
    isHydrated: hydrated,
  }
}

export default useTheme
