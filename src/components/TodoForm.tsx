/**
 * TodoForm Component
 * Task 9.3: Create TodoForm component (add/edit form with all fields)
 */

import type { CreateTodoInput, Priority, Reminder, Todo } from '@/types'
import { createRelativeReminder } from '@/utils/reminder'
import { ArrowLeft, Save } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PrioritySelector } from './PrioritySelector'
import { TagInput } from './TagInput'
import { TimeSelector } from './TimeSelector'

interface TodoFormProps {
  todo?: Todo | null
  onSubmit: (data: CreateTodoInput) => void
  onCancel: () => void
}

export function TodoForm({ todo, onSubmit, onCancel }: TodoFormProps) {
  const { t } = useTranslation()
  const isEditing = !!todo

  // Form state - default title "1" for new todos, default to 1 minute relative reminder
  const [title, setTitle] = useState(todo?.title || '1')
  const [description, setDescription] = useState(todo?.description || '')
  const [priority, setPriority] = useState<Priority>(todo?.priority || 'medium')
  const [tags, setTags] = useState<string[]>(todo?.tags || [])
  const [reminder, setReminder] = useState<Reminder | null>(
    todo?.reminder || createRelativeReminder(1 * 60 * 1000) // Default 1 minute (matches custom time default)
  )

  // Validation
  const isValid = title.trim().length > 0 && reminder !== null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('handleSubmit', { title, description, priority, tags, reminder })
    if (!isValid || !reminder) {
      console.log('handleSubmit invalid', { isValid, reminder })
      return
    }

    const data: CreateTodoInput = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      tags,
      completed: todo?.completed || false,
      reminder,
    }

    onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded-lg text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {isEditing ? t('todo.editTodo') : t('todo.addNew')}
        </h2>
      </div>

      {/* Form content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {t('todo.title')} *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('todo.titlePlaceholder')}
            maxLength={100}
            autoFocus
            className="
              w-full px-3 py-2 rounded-lg text-sm
              border border-gray-200 dark:border-gray-700
              bg-white dark:bg-gray-800
              text-gray-900 dark:text-gray-100
              placeholder:text-gray-400
              focus:border-primary-500 focus:ring-1 focus:ring-primary-500
            "
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {t('todo.descriptionPlaceholder')}
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('todo.descriptionPlaceholder')}
            maxLength={500}
            rows={3}
            className="
              w-full px-3 py-2 rounded-lg text-sm resize-none
              border border-gray-200 dark:border-gray-700
              bg-white dark:bg-gray-800
              text-gray-900 dark:text-gray-100
              placeholder:text-gray-400
              focus:border-primary-500 focus:ring-1 focus:ring-primary-500
            "
          />
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('todo.priority.label')}
          </label>
          <PrioritySelector value={priority} onChange={setPriority} />
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {t('todo.tags.label')}
          </label>
          <TagInput value={tags} onChange={setTags} />
        </div>

        {/* Reminder */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('todo.reminder.label')} *
          </label>
          <TimeSelector
            value={reminder}
            onChange={setReminder}
            defaultTab={isEditing ? undefined : 'relative'}
            autoFocusCustom={!isEditing}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
        <button
          type="submit"
          disabled={!isValid}
          className="
            w-full flex items-center justify-center gap-2
            py-2.5 px-4 rounded-lg
            bg-primary-500 hover:bg-primary-600
            text-white font-medium
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-colors
          "
        >
          <Save className="w-4 h-4" />
          {t('common.save')}
        </button>
      </div>
    </form>
  )
}

export default TodoForm
