/**
 * TimeSelector Component
 * Tab-based selector for fixed/relative/recurring reminders
 * Refactored: Uses sub-components for each tab content
 */

import { useState } from 'react'
import { Calendar, Timer, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Reminder, ReminderType } from '@/types'
import { createFixedReminder, createRelativeReminder, createRecurringReminder, generateCronExpression } from '@/utils/reminder'
import { MINUTES } from '@/utils/constants'
import { useSettingsStore } from '@/store/settingsStore'
import { FixedTimeSelector } from './FixedTimeSelector'
import { RelativeTimeSelector } from './RelativeTimeSelector'
import { RecurringTimeSelector } from './RecurringTimeSelector'
import dayjs from 'dayjs'

interface TimeSelectorProps {
  value: Reminder | null
  onChange: (reminder: Reminder) => void
  /** Default tab to show (overrides value.type when set) */
  defaultTab?: ReminderType
  /** Auto focus on custom time input when relative tab is active */
  autoFocusCustom?: boolean
}

type Tab = ReminderType

const TABS = [
  { id: 'fixed' as Tab, icon: Calendar, labelKey: 'todo.reminder.fixed' },
  { id: 'relative' as Tab, icon: Timer, labelKey: 'todo.reminder.relative' },
  { id: 'recurring' as Tab, icon: Repeat, labelKey: 'todo.reminder.recurring' },
] as const

export function TimeSelector({ value, onChange, defaultTab, autoFocusCustom }: TimeSelectorProps) {
  const { t } = useTranslation()
  const language = useSettingsStore((s) => s.settings.language)

  // Determine active tab from defaultTab prop, then current value
  const [activeTab, setActiveTab] = useState<Tab>(defaultTab || value?.type || 'fixed')

  // Tab change handler - trigger onChange with default value for that tab
  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab)
    
    // Emit a default reminder for the new tab type
    switch (tab) {
      case 'fixed': {
        const defaultTime = dayjs().add(1, 'hour').startOf('hour').valueOf()
        onChange(createFixedReminder(defaultTime))
        break
      }
      case 'relative': {
        onChange(createRelativeReminder(MINUTES.FIFTEEN))
        break
      }
      case 'recurring': {
        const defaultCron = generateCronExpression('daily', 9, 0)
        onChange(createRecurringReminder(defaultCron))
        break
      }
    }
  }

  return (
    <div className="space-y-4">
      {/* Tab buttons */}
      <div className="flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`
                flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md
                text-xs font-medium transition-all
                ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-gray-700 text-primary-600 dark:text-primary-400 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }
              `}
            >
              <Icon className="w-3.5 h-3.5" />
              {String(t(tab.labelKey))}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="min-h-[120px]">
        {activeTab === 'fixed' && (
          <FixedTimeSelector
            value={value}
            onChange={onChange}
            language={language}
          />
        )}

        {activeTab === 'relative' && (
          <RelativeTimeSelector
            value={value}
            onChange={onChange}
            language={language}
            autoFocusCustom={autoFocusCustom}
          />
        )}

        {activeTab === 'recurring' && (
          <RecurringTimeSelector
            value={value}
            onChange={onChange}
            language={language}
          />
        )}
      </div>
    </div>
  )
}

export default TimeSelector
