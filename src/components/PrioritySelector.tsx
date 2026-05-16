/**
 * PrioritySelector Component
 * Task 9.6: Create PrioritySelector component (high/medium/low buttons)
 */

import { useTranslation } from 'react-i18next'
import type { Priority } from '@/types'

interface PrioritySelectorProps {
  value: Priority
  onChange: (priority: Priority) => void
}

const PRIORITIES: { value: Priority; color: string; bgColor: string; activeColor: string }[] = [
  {
    value: 'high',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'hover:bg-red-50 dark:hover:bg-red-900/30',
    activeColor: 'bg-red-100 dark:bg-red-900/50 border-red-300 dark:border-red-700',
  },
  {
    value: 'medium',
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'hover:bg-yellow-50 dark:hover:bg-yellow-900/30',
    activeColor: 'bg-yellow-100 dark:bg-yellow-900/50 border-yellow-300 dark:border-yellow-700',
  },
  {
    value: 'low',
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'hover:bg-green-50 dark:hover:bg-green-900/30',
    activeColor: 'bg-green-100 dark:bg-green-900/50 border-green-300 dark:border-green-700',
  },
]

export function PrioritySelector({ value, onChange }: PrioritySelectorProps) {
  const { t } = useTranslation()

  return (
    <div className="flex gap-2">
      {PRIORITIES.map((priority) => {
        const isActive = value === priority.value
        return (
          <button
            key={priority.value}
            type="button"
            onClick={() => onChange(priority.value)}
            className={`
              flex-1 py-2 px-3 rounded-lg text-sm font-medium
              border transition-all
              ${priority.color}
              ${
                isActive
                  ? priority.activeColor
                  : `border-gray-200 dark:border-gray-700 ${priority.bgColor}`
              }
            `}
          >
            {t(`todo.priority.${priority.value}`)}
          </button>
        )
      })}
    </div>
  )
}

export default PrioritySelector
