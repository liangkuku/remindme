/**
 * TodoItem Component
 * Task 9.1: Create TodoItem component (card with checkbox, title, priority, tags, time)
 */

import { Check, Trash2, Bell, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Todo, Priority } from '@/types'
import { formatSmartDate } from '@/utils/date'
import { isReminderDue } from '@/utils/reminder'
import { useSettingsStore } from '@/store/settingsStore'

// Priority color mapping
const PRIORITY_COLORS: Record<Priority, { bg: string; text: string; border: string }> = {
  high: {
    bg: 'bg-red-50 dark:bg-red-900/20',
    text: 'text-red-600 dark:text-red-400',
    border: 'border-l-red-500',
  },
  medium: {
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    text: 'text-yellow-600 dark:text-yellow-400',
    border: 'border-l-yellow-500',
  },
  low: {
    bg: 'bg-green-50 dark:bg-green-900/20',
    text: 'text-green-600 dark:text-green-400',
    border: 'border-l-green-500',
  },
}

interface TodoItemProps {
  todo: Todo
  onToggle: (id: string) => void
  onClick: (todo: Todo) => void
  onDelete: (id: string) => void
}

export function TodoItem({ todo, onToggle, onClick, onDelete }: TodoItemProps) {
  const { t } = useTranslation()
  const language = useSettingsStore((s) => s.settings.language)
  const colors = PRIORITY_COLORS[todo.priority]
  const isPast = isReminderDue(todo.reminder)

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggle(todo.id)
  }

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete(todo.id)
  }

  return (
    <div
      onClick={() => onClick(todo)}
      className={`
        group relative flex items-start gap-3 p-3 rounded-lg cursor-pointer
        border-l-4 ${colors.border}
        bg-white dark:bg-gray-800
        hover:shadow-md dark:hover:shadow-gray-900/50
        transition-all duration-200
        ${todo.completed ? 'opacity-60' : ''}
      `}
    >
      {/* Checkbox */}
      <button
        onClick={handleCheckboxClick}
        className={`
          flex-shrink-0 w-5 h-5 mt-0.5 rounded border-2 
          flex items-center justify-center
          transition-colors
          ${
            todo.completed
              ? 'bg-primary-500 border-primary-500 text-white'
              : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'
          }
        `}
      >
        {todo.completed && <Check className="w-3 h-3" />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Title */}
        <h3
          className={`
            text-sm font-medium text-gray-900 dark:text-gray-100
            ${todo.completed ? 'line-through text-gray-500 dark:text-gray-400' : ''}
            truncate
          `}
        >
          {todo.title}
        </h3>

        {/* Description preview */}
        {todo.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
            {todo.description}
          </p>
        )}

        {/* Meta row: priority badge, tags, time */}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {/* Priority badge */}
          <span
            className={`
              inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium
              ${colors.bg} ${colors.text}
            `}
          >
            {t(`todo.priority.${todo.priority}`)}
          </span>

          {/* Tags */}
          {todo.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-1.5 py-0.5 rounded text-xs
                bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
            >
              {tag}
            </span>
          ))}
          {todo.tags.length > 2 && (
            <span className="text-xs text-gray-400">+{todo.tags.length - 2}</span>
          )}

          {/* Time indicator */}
          <span
            className={`
              inline-flex items-center gap-1 text-xs
              ${isPast ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}
            `}
          >
            {isPast ? (
              <Bell className="w-3 h-3" />
            ) : (
              <Clock className="w-3 h-3" />
            )}
            {formatSmartDate(todo.reminder.nextTrigger, language)}
          </span>
        </div>
      </div>

      {/* Delete button - appears on hover */}
      <button
        onClick={handleDeleteClick}
        className="
          absolute right-2 top-2
          opacity-0 group-hover:opacity-100
          p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30
          transition-all
        "
        title={t('common.delete')}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}

export default TodoItem
