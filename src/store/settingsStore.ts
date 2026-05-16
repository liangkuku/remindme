/**
 * Settings Store - Zustand state management for app settings
 */

import { create } from 'zustand'
import {
  Settings,
  Theme,
  Language,
  NotificationSettings,
  DEFAULT_SETTINGS,
} from '@/types'
import * as storage from '@/storage'

// ============================================
// Store Types
// ============================================

export interface SettingsState {
  /** Current settings */
  settings: Settings
  /** Loading state */
  loading: boolean
  /** Whether the store has been hydrated from storage */
  hydrated: boolean
}

export interface SettingsActions {
  /** Update all settings */
  updateSettings: (settings: Partial<Settings>) => Promise<void>
  /** Update notification settings */
  updateNotifications: (notifications: Partial<NotificationSettings>) => Promise<void>
  /** Set theme */
  setTheme: (theme: Theme) => Promise<void>
  /** Set language */
  setLanguage: (language: Language) => Promise<void>
  /** Reset settings to defaults */
  resetSettings: () => Promise<void>
  /** Hydrate store from storage */
  hydrate: () => Promise<void>
}

export type SettingsStore = SettingsState & SettingsActions

// ============================================
// Store Implementation
// ============================================

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  // Initial state
  settings: DEFAULT_SETTINGS,
  loading: false,
  hydrated: false,

  // Actions
  updateSettings: async (partialSettings) => {
    const { settings } = get()
    const newSettings = { ...settings, ...partialSettings }

    set({ settings: newSettings })
    storage.saveSettings(newSettings)
  },

  updateNotifications: async (notifications) => {
    const { settings } = get()
    const newSettings = {
      ...settings,
      notifications: { ...settings.notifications, ...notifications },
    }

    set({ settings: newSettings })
    storage.saveSettings(newSettings)
  },

  setTheme: async (theme) => {
    const { settings } = get()
    const newSettings = { ...settings, theme }

    set({ settings: newSettings })
    storage.saveSettings(newSettings)
  },

  setLanguage: async (language) => {
    const { settings } = get()
    const newSettings = { ...settings, language }

    set({ settings: newSettings })
    storage.saveSettings(newSettings)
  },

  resetSettings: async () => {
    set({ settings: DEFAULT_SETTINGS })
    storage.saveSettings(DEFAULT_SETTINGS)
  },

  hydrate: async () => {
    set({ loading: true })

    try {
      // Initialize storage with defaults if needed
      await storage.initializeStorage()

      // Load settings
      const settings = await storage.getSettings()
      set({
        settings,
        loading: false,
        hydrated: true,
      })

      // Listen for external changes (cross-tab sync)
      storage.listen('settings', (newSettings) => {
        if (newSettings) {
          set({ settings: newSettings })
        }
      })
    } catch (err) {
      console.error('Failed to hydrate settings:', err)
      set({
        loading: false,
        hydrated: true,
      })
    }
  },
}))

// ============================================
// Selectors
// ============================================

export const selectSettings = (state: SettingsStore) => state.settings
export const selectTheme = (state: SettingsStore) => state.settings.theme
export const selectLanguage = (state: SettingsStore) => state.settings.language
export const selectNotifications = (state: SettingsStore) =>
  state.settings.notifications
export const selectLoading = (state: SettingsStore) => state.loading
export const selectHydrated = (state: SettingsStore) => state.hydrated
