/**
 * Options Page App Component
 * Task 11: Options UI Implementation
 */

import { useState, useRef } from 'react'
import {
  Bell,
  BellOff,
  Palette,
  Keyboard,
  Database,
  Download,
  Upload,
  Trash2,
  ExternalLink,
  Check,
  Volume2,
  VolumeX,
  BadgeInfo,
  BadgeCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '@/store/settingsStore'
import { useTodoStore } from '@/store/todoStore'
import type { Language } from '@/types'
import { ThemeToggle } from '@/components'
import { useTheme } from '@/hooks'
import * as storage from '@/storage'
import { changeLanguage } from '@/i18n'

// Toggle switch component
function Toggle({
  enabled,
  onChange,
  disabled = false,
}: {
  enabled: boolean
  onChange: (enabled: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!enabled)}
      disabled={disabled}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full
        transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${enabled ? 'bg-primary-500' : 'bg-gray-200 dark:bg-gray-700'}
      `}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white shadow-sm
          transition-transform
          ${enabled ? 'translate-x-6' : 'translate-x-1'}
        `}
      />
    </button>
  )
}

// Settings section component
function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <section className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-700">
        <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400">
          <Icon className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </section>
  )
}

// Setting row component
function SettingRow({
  label,
  description,
  icon: Icon,
  children,
}: {
  label: string
  description?: string
  icon?: React.ElementType
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-0.5 text-gray-400">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div>
          <div className="text-sm font-medium text-gray-900 dark:text-white">{label}</div>
          {description && (
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</div>
          )}
        </div>
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

function App() {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Store state
  const settings = useSettingsStore((s) => s.settings)
  const updateNotifications = useSettingsStore((s) => s.updateNotifications)
  const setLanguage = useSettingsStore((s) => s.setLanguage)
  const hydrated = useTodoStore((s) => s.hydrated)

  // Theme hook - handles applying dark class to root
  useTheme()

  // UI state
  const [showSaved, setShowSaved] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [importStatus, setImportStatus] = useState<'success' | 'error' | null>(null)

  // Show saved indicator
  const showSavedIndicator = () => {
    setShowSaved(true)
    setTimeout(() => setShowSaved(false), 2000)
  }

  // Handle notification toggle
  const handleNotificationToggle = async (key: keyof typeof settings.notifications, value: boolean) => {
    await updateNotifications({ [key]: value })
    showSavedIndicator()
  }

  // Handle language change
  const handleLanguageChange = async (lang: Language) => {
    await setLanguage(lang)
    changeLanguage(lang)
    showSavedIndicator()
  }

  // Handle export
  const handleExport = async () => {
    try {
      const data = await storage.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `remindme-export-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  // Handle import
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const data = JSON.parse(text)
      const result = await storage.importData(data)

      if (result.valid) {
        setImportStatus('success')
        // Refresh stores
        window.location.reload()
      } else {
        setImportStatus('error')
      }
    } catch (error) {
      console.error('Import failed:', error)
      setImportStatus('error')
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    setTimeout(() => setImportStatus(null), 3000)
  }

  // Handle clear all
  const handleClearAll = async () => {
    await storage.clear()
    await storage.initializeStorage()
    setShowClearConfirm(false)
    window.location.reload()
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-2xl mx-auto px-6 py-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('settings.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t('common.appName')}
          </p>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        {/* Notifications Section */}
        <Section title={t('settings.notifications.title')} icon={Bell}>
          <SettingRow
            label={t('settings.notifications.popup')}
            description={t('settings.notifications.popupDesc')}
            icon={settings.notifications.popup ? Bell : BellOff}
          >
            <Toggle
              enabled={settings.notifications.popup}
              onChange={(v) => handleNotificationToggle('popup', v)}
            />
          </SettingRow>

          <SettingRow
            label={t('settings.notifications.badge')}
            description={t('settings.notifications.badgeDesc')}
            icon={settings.notifications.badge ? BadgeCheck : BadgeInfo}
          >
            <Toggle
              enabled={settings.notifications.badge}
              onChange={(v) => handleNotificationToggle('badge', v)}
            />
          </SettingRow>

          <SettingRow
            label={t('settings.notifications.sound')}
            description={t('settings.notifications.soundDesc')}
            icon={settings.notifications.sound ? Volume2 : VolumeX}
          >
            <Toggle
              enabled={settings.notifications.sound}
              onChange={(v) => handleNotificationToggle('sound', v)}
            />
          </SettingRow>
        </Section>

        {/* Appearance Section */}
        <Section title={t('settings.appearance.title')} icon={Palette}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                {t('settings.appearance.theme')}
              </label>
              <ThemeToggle variant="buttons" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                {t('settings.appearance.language')}
              </label>
              <select
                value={settings.language}
                onChange={(e) => handleLanguageChange(e.target.value as Language)}
                className="
                  w-full px-3 py-2 rounded-lg text-sm
                  border border-gray-200 dark:border-gray-700
                  bg-white dark:bg-gray-800
                  text-gray-900 dark:text-gray-100
                  focus:border-primary-500 focus:ring-1 focus:ring-primary-500
                "
              >
                <option value="zh-CN">{t('settings.appearance.languageOptions.zh-CN')}</option>
                <option value="en-US">{t('settings.appearance.languageOptions.en-US')}</option>
              </select>
            </div>
          </div>
        </Section>

        {/* Shortcuts Section */}
        <Section title={t('settings.shortcuts.title')} icon={Keyboard}>
          <div className="space-y-3">
            <SettingRow label={t('settings.shortcuts.openPopup')}>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono text-gray-600 dark:text-gray-300">
                {settings.shortcuts.openPopup}
              </kbd>
            </SettingRow>

            <SettingRow label={t('settings.shortcuts.quickAdd')}>
              <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono text-gray-600 dark:text-gray-300">
                {settings.shortcuts.quickAdd}
              </kbd>
            </SettingRow>

            <p className="text-xs text-gray-500 dark:text-gray-400 pt-2">
              {t('settings.shortcuts.configureHint')}{' '}
              <a
                href="chrome://extensions/shortcuts"
                onClick={(e) => {
                  e.preventDefault()
                  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
                }}
                className="text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
              >
                {t('settings.shortcuts.configureLink')}
                <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
        </Section>

        {/* Data Management Section */}
        <Section title={t('settings.data.title')} icon={Database}>
          <div className="space-y-3">
            <button
              onClick={handleExport}
              className="
                w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg
                border border-gray-200 dark:border-gray-700
                text-gray-700 dark:text-gray-300
                hover:bg-gray-50 dark:hover:bg-gray-700
                transition-colors
              "
            >
              <Download className="w-4 h-4" />
              {t('settings.data.export')}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="
                w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg
                border border-gray-200 dark:border-gray-700
                text-gray-700 dark:text-gray-300
                hover:bg-gray-50 dark:hover:bg-gray-700
                transition-colors
              "
            >
              <Upload className="w-4 h-4" />
              {t('settings.data.import')}
            </button>

            {importStatus === 'success' && (
              <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                <Check className="w-4 h-4" />
                {t('settings.data.importSuccess')}
              </p>
            )}
            {importStatus === 'error' && (
              <p className="text-sm text-red-600 dark:text-red-400">
                {t('settings.data.importError')}
              </p>
            )}

            <button
              onClick={() => setShowClearConfirm(true)}
              className="
                w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg
                border border-red-200 dark:border-red-900
                text-red-600 dark:text-red-400
                hover:bg-red-50 dark:hover:bg-red-900/30
                transition-colors
              "
            >
              <Trash2 className="w-4 h-4" />
              {t('settings.data.clear')}
            </button>
          </div>
        </Section>
      </main>

      {/* Saved indicator */}
      {showSaved && (
        <div
          className="
            fixed bottom-6 right-6
            flex items-center gap-2 px-4 py-2.5 rounded-lg
            bg-green-500 text-white shadow-lg
            animate-fade-in
          "
        >
          <Check className="w-4 h-4" />
          {t('settings.saved')}
        </div>
      )}

      {/* Clear confirmation modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {t('settings.data.clearConfirm.title')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              {t('settings.data.clearConfirm.message')}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="
                  flex-1 py-2.5 px-4 rounded-lg
                  border border-gray-200 dark:border-gray-700
                  text-gray-700 dark:text-gray-300
                  hover:bg-gray-50 dark:hover:bg-gray-700
                "
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleClearAll}
                className="
                  flex-1 py-2.5 px-4 rounded-lg
                  bg-red-500 hover:bg-red-600
                  text-white
                "
              >
                {t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
