/**
 * TodoList Component
 * Task 9.2: Create TodoList component (grouped by priority)
 */

import { useTranslation } from 'react-i18next'
import type { Todo, Priority } from '@/types'
import { TodoItem } from './TodoItem'

interface TodoListProps {
  todos: Todo[]
  onToggle: (id: string) => void
  onClick: (todo: Todo) => void
  onDelete: (id: string) => void
  emptyMessage?: string
}

// Priority order for grouping
const PRIORITY_ORDER: Priority[] = ['high', 'medium', 'low']

export function TodoList({ todos, onToggle, onClick, onDelete, emptyMessage }: TodoListProps) {
  const { t } = useTranslation()

  if (todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          <span className="text-2xl">📋</span>
        </div>
        <p className="text-gray-500 dark:text-gray-400">
          {emptyMessage || t('todo.noTodos')}
        </p>
      </div>
    )
  }

  // Group todos by priority
  const groupedTodos = PRIORITY_ORDER.reduce(
    (acc, priority) => {
      const filtered = todos.filter((todo) => todo.priority === priority)
      if (filtered.length > 0) {
        acc[priority] = filtered
      }
      return acc
    },
    {} as Record<Priority, Todo[]>
  )

  // Check if we have multiple priority groups to show headers
  const priorityKeys = Object.keys(groupedTodos) as Priority[]
  const showGroupHeaders = priorityKeys.length > 1

  return (
    <div className="space-y-4">
      {priorityKeys.map((priority) => (
        <div key={priority}>
          {/* Priority group header */}
          {showGroupHeaders && (
            <div className="flex items-center gap-2 mb-2 px-1">
              <div
                className={`w-2 h-2 rounded-full ${
                  priority === 'high'
                    ? 'bg-red-500'
                    : priority === 'medium'
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                }`}
              />
              <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {t(`todo.priority.${priority}`)} ({groupedTodos[priority].length})
              </h3>
            </div>
          )}

          {/* Todo items */}
          <div className="space-y-2">
            {groupedTodos[priority].map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={onToggle}
                onClick={onClick}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default TodoList
