/**
 * FixedTimeSelector Component
 * Select a specific date and time for reminder
 */

import { useState } from 'react'
import { Clock } from 'lucide-react'
import dayjs from 'dayjs'
import type { Reminder } from '@/types'
import { createFixedReminder } from '@/utils/reminder'
import { formatDate } from '@/utils/date'
import type { Language } from '@/types'

interface FixedTimeSelectorProps {
  value: Reminder | null
  onChange: (reminder: Reminder) => void
  language: Language
}

export function FixedTimeSelector({ value, onChange, language }: FixedTimeSelectorProps) {
  // Fixed time state
  const [fixedDate, setFixedDate] = useState(() => {
    if (value?.type === 'fixed') {
      return dayjs(value.time).format('YYYY-MM-DD')
    }
    return dayjs().add(1, 'hour').format('YYYY-MM-DD')
  })
  
  const [fixedTime, setFixedTime] = useState(() => {
    if (value?.type === 'fixed') {
      return dayjs(value.time).format('HH:mm')
    }
    return dayjs().add(1, 'hour').startOf('hour').format('HH:mm')
  })

  const handleChange = (date: string, time: string) => {
    setFixedDate(date)
    setFixedTime(time)
    const timestamp = dayjs(`${date} ${time}`).valueOf()
    if (timestamp > Date.now()) {
      onChange(createFixedReminder(timestamp))
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            {language === 'zh-CN' ? '日期' : 'Date'}
          </label>
          <input
            type="date"
            value={fixedDate}
            min={dayjs().format('YYYY-MM-DD')}
            onChange={(e) => handleChange(e.target.value, fixedTime)}
            className="
              w-full px-3 py-2 rounded-lg text-sm
              border border-gray-200 dark:border-gray-700
              bg-white dark:bg-gray-800
              text-gray-900 dark:text-gray-100
              focus:border-primary-500 focus:ring-1 focus:ring-primary-500
            "
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
            {language === 'zh-CN' ? '时间' : 'Time'}
          </label>
          <input
            type="time"
            value={fixedTime}
            onChange={(e) => handleChange(fixedDate, e.target.value)}
            className="
              w-full px-3 py-2 rounded-lg text-sm
              border border-gray-200 dark:border-gray-700
              bg-white dark:bg-gray-800
              text-gray-900 dark:text-gray-100
              focus:border-primary-500 focus:ring-1 focus:ring-primary-500
            "
          />
        </div>
      </div>
      {/* Preview */}
      <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
        <Clock className="w-3 h-3" />
        {formatDate(dayjs(`${fixedDate} ${fixedTime}`).valueOf(), language)}
      </div>
    </div>
  )
}

export default FixedTimeSelector
