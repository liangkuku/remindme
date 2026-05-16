/**
 * RelativeTimeSelector Component
 * Select a relative time delay for reminder (e.g., 5 minutes, 1 hour)
 */

import { useState, useRef, useEffect } from 'react'
import { Timer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Reminder, Language } from '@/types'
import { createRelativeReminder } from '@/utils/reminder'
import { formatDate } from '@/utils/date'
import { RELATIVE_TIME_PRESETS, DEFAULT_CUSTOM_TIME, MINUTES } from '@/utils/constants'

interface RelativeTimeSelectorProps {
  value: Reminder | null
  onChange: (reminder: Reminder) => void
  language: Language
  autoFocusCustom?: boolean
}

export function RelativeTimeSelector({ 
  value, 
  onChange, 
  language, 
  autoFocusCustom 
}: RelativeTimeSelectorProps) {
  const { t } = useTranslation()
  const customHoursRef = useRef<HTMLInputElement>(null)

  // Relative time state
  const [relativeDelay, setRelativeDelay] = useState(() => {
    if (value?.type === 'relative') {
      return value.delay
    }
    return MINUTES.FIFTEEN
  })

  // Custom relative time state
  const [customHours, setCustomHours] = useState(DEFAULT_CUSTOM_TIME.hours as number)
  const [customMinutes, setCustomMinutes] = useState(DEFAULT_CUSTOM_TIME.minutes as number)
  const [customSeconds, setCustomSeconds] = useState(DEFAULT_CUSTOM_TIME.seconds as number)
  const [isCustomMode, setIsCustomMode] = useState(autoFocusCustom)

  // Auto focus on custom time input
  useEffect(() => {
    if (autoFocusCustom && customHoursRef.current) {
      const timer = setTimeout(() => {
        customHoursRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [autoFocusCustom])

  const handlePresetChange = (delay: number) => {
    setRelativeDelay(delay)
    setIsCustomMode(false)
    onChange(createRelativeReminder(delay))
  }

  const handleCustomChange = (hours: number, minutes: number, seconds: number) => {
    setCustomHours(hours)
    setCustomMinutes(minutes)
    setCustomSeconds(seconds)
    setIsCustomMode(true)
    const delay = (hours * 60 * 60 + minutes * 60 + seconds) * 1000
    if (delay > 0) {
      setRelativeDelay(delay)
      onChange(createRelativeReminder(delay))
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {RELATIVE_TIME_PRESETS.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => handlePresetChange(option.value)}
            className={`
              py-2 px-3 rounded-lg text-sm font-medium
              border transition-all
              ${
                relativeDelay === option.value && !isCustomMode
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                  : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300'
              }
            `}
          >
            {String(t(`todo.reminder.relativeUnits.${option.label.replace(/[^a-z]/gi, '')}`, option.label))}
          </button>
        ))}
      </div>
      
      {/* Custom time input */}
      <div className="space-y-2">
        <label className="block text-xs text-gray-500 dark:text-gray-400">
          {String(t('todo.reminder.customTime', language === 'zh-CN' ? '自定义时间' : 'Custom Time'))}
        </label>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <input
              ref={customHoursRef}
              type="number"
              min={0}
              max={99}
              value={customHours}
              onChange={(e) => handleCustomChange(Math.max(0, parseInt(e.target.value) || 0), customMinutes, customSeconds)}
              className="
                w-14 px-2 py-1.5 rounded-lg text-sm text-center
                border border-gray-200 dark:border-gray-700
                bg-white dark:bg-gray-800
                text-gray-900 dark:text-gray-100
                focus:border-primary-500 focus:ring-1 focus:ring-primary-500
              "
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {String(t('todo.reminder.customUnits.hours', language === 'zh-CN' ? '时' : 'h'))}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={59}
              value={customMinutes}
              onChange={(e) => handleCustomChange(customHours, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)), customSeconds)}
              className="
                w-14 px-2 py-1.5 rounded-lg text-sm text-center
                border border-gray-200 dark:border-gray-700
                bg-white dark:bg-gray-800
                text-gray-900 dark:text-gray-100
                focus:border-primary-500 focus:ring-1 focus:ring-primary-500
              "
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {String(t('todo.reminder.customUnits.minutes', language === 'zh-CN' ? '分' : 'm'))}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={59}
              value={customSeconds}
              onChange={(e) => handleCustomChange(customHours, customMinutes, Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
              className="
                w-14 px-2 py-1.5 rounded-lg text-sm text-center
                border border-gray-200 dark:border-gray-700
                bg-white dark:bg-gray-800
                text-gray-900 dark:text-gray-100
                focus:border-primary-500 focus:ring-1 focus:ring-primary-500
              "
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {String(t('todo.reminder.customUnits.seconds', language === 'zh-CN' ? '秒' : 's'))}
            </span>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
        <Timer className="w-3 h-3" />
        {formatDate(Date.now() + relativeDelay, language)}
      </div>
    </div>
  )
}

export default RelativeTimeSelector
