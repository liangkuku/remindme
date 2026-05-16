/**
 * RecurringTimeSelector Component
 * Select a recurring schedule (daily, weekly, monthly) for reminder
 */

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { Reminder, Language } from '@/types'
import { createRecurringReminder, generateCronExpression } from '@/utils/reminder'
import { getWeekdayNames } from '@/utils/date'

interface RecurringTimeSelectorProps {
  value: Reminder | null
  onChange: (reminder: Reminder) => void
  language: Language
}

const RECURRING_PATTERNS = ['daily', 'weekly', 'monthly'] as const
type RecurringPattern = (typeof RECURRING_PATTERNS)[number]

export function RecurringTimeSelector({ value, onChange, language }: RecurringTimeSelectorProps) {
  const { t } = useTranslation()

  // Recurring state
  const [pattern, setPattern] = useState<RecurringPattern>('daily')
  const [hour, setHour] = useState(() => {
    if (value?.type === 'recurring') {
      const parts = value.cron.split(' ')
      return parseInt(parts[1], 10) || 9
    }
    return 9
  })
  const [minute, setMinute] = useState(() => {
    if (value?.type === 'recurring') {
      const parts = value.cron.split(' ')
      return parseInt(parts[0], 10) || 0
    }
    return 0
  })
  const [dayOfWeek, setDayOfWeek] = useState(1) // Monday
  const [dayOfMonth, setDayOfMonth] = useState(1)

  const weekdayNames = useMemo(() => getWeekdayNames(language), [language])

  const handleChange = (
    newPattern: RecurringPattern,
    newHour: number,
    newMinute: number,
    dayValue?: number
  ) => {
    setPattern(newPattern)
    setHour(newHour)
    setMinute(newMinute)
    
    if (newPattern === 'weekly') {
      setDayOfWeek(dayValue ?? 1)
    } else if (newPattern === 'monthly') {
      setDayOfMonth(dayValue ?? 1)
    }

    const cron = generateCronExpression(newPattern, newHour, newMinute, dayValue)
    onChange(createRecurringReminder(cron))
  }

  return (
    <div className="space-y-3">
      {/* Pattern selection */}
      <div className="flex gap-2">
        {RECURRING_PATTERNS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() =>
              handleChange(
                p,
                hour,
                minute,
                p === 'weekly' ? dayOfWeek : p === 'monthly' ? dayOfMonth : undefined
              )
            }
            className={`
              flex-1 py-2 px-3 rounded-lg text-sm font-medium
              border transition-all
              ${
                pattern === p
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                  : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
              }
            `}
          >
            {String(t(`todo.reminder.recurringOptions.${p}`))}
          </button>
        ))}
      </div>

      {/* Day selection for weekly */}
      {pattern === 'weekly' && (
        <div className="flex flex-wrap gap-1">
          {weekdayNames.map((name, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleChange(pattern, hour, minute, index)}
              className={`
                px-2 py-1 rounded text-xs font-medium
                ${
                  dayOfWeek === index
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }
              `}
            >
              {name.slice(0, 2)}
            </button>
          ))}
        </div>
      )}

      {/* Day selection for monthly */}
      {pattern === 'monthly' && (
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            {language === 'zh-CN' ? '每月第几日' : 'Day of month'}
          </label>
          <select
            value={dayOfMonth}
            onChange={(e) => handleChange(pattern, hour, minute, parseInt(e.target.value, 10))}
            className="
              w-full px-3 py-2 rounded-lg text-sm
              border border-gray-200 dark:border-gray-700
              bg-white dark:bg-gray-800
              text-gray-900 dark:text-gray-100
            "
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Time selection */}
      <div className="flex gap-2 items-center">
        <span className="text-xs text-gray-500">{String(t('todo.reminder.at'))}</span>
        <input
          type="time"
          value={`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`}
          onChange={(e) => {
            const [h, m] = e.target.value.split(':').map(Number)
            handleChange(
              pattern,
              h,
              m,
              pattern === 'weekly' ? dayOfWeek : pattern === 'monthly' ? dayOfMonth : undefined
            )
          }}
          className="
            px-3 py-2 rounded-lg text-sm
            border border-gray-200 dark:border-gray-700
            bg-white dark:bg-gray-800
            text-gray-900 dark:text-gray-100
            focus:border-primary-500 focus:ring-1 focus:ring-primary-500
          "
        />
      </div>
    </div>
  )
}

export default RecurringTimeSelector
