/**
 * Popup App Component
 * Task 10: Popup UI Implementation
 */

import { useState } from 'react'
import { Plus, Settings, Bell, CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTodoStore, selectActiveTodos, selectPastTodos } from '@/store/todoStore'
import type { Todo, CreateTodoInput } from '@/types'
import { TodoList, TodoForm } from '@/components'
import { useTheme } from '@/hooks'

// Views
type View = 'list' | 'add' | 'edit'
type Tab = 'active' | 'past'

function App() {
  const { t } = useTranslation()
  const [view, setView] = useState<View>('list')
  const [activeTab, setActiveTab] = useState<Tab>('active')
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // Store hooks
  const hydrated = useTodoStore((s) => s.hydrated)
  const activeTodos = useTodoStore(selectActiveTodos)
  const pastTodos = useTodoStore(selectPastTodos)
  const addTodo = useTodoStore((s) => s.addTodo)
  const updateTodo = useTodoStore((s) => s.updateTodo)
  const deleteTodo = useTodoStore((s) => s.deleteTodo)
  const toggleComplete = useTodoStore((s) => s.toggleComplete)

  // Theme hook - handles applying dark class to root
  useTheme()

  // Current todos based on tab
  const currentTodos = activeTab === 'active' ? activeTodos : pastTodos

  // Handlers
  const handleAdd = () => {
    setEditingTodo(null)
    setView('add')
  }

  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo)
    setView('edit')
  }

  const handleFormSubmit = async (data: CreateTodoInput) => {
    if (editingTodo) {
      await updateTodo(editingTodo.id, data)
    } else {
      await addTodo(data)
    }
    setView('list')
    setEditingTodo(null)
  }

  const handleFormCancel = () => {
    setView('list')
    setEditingTodo(null)
  }

  const handleToggle = async (id: string) => {
    await toggleComplete(id)
  }

  const handleDeleteClick = (id: string) => {
    setDeleteConfirmId(id)
  }

  const handleDeleteConfirm = async () => {
    if (deleteConfirmId) {
      await deleteTodo(deleteConfirmId)
      setDeleteConfirmId(null)
    }
  }

  const handleOpenSettings = () => {
    chrome.runtime.openOptionsPage()
  }

  // Loading state
  if (!hydrated) {
    return (
      <div className="w-[360px] h-[500px] flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  // Form view
  if (view === 'add' || view === 'edit') {
    return (
      <div className="w-[360px] h-[500px] bg-white dark:bg-gray-900">
        <TodoForm
          todo={editingTodo}
          onSubmit={handleFormSubmit}
          onCancel={handleFormCancel}
        />
      </div>
    )
  }

  // List view
  return (
    <div className="w-[360px] h-[500px] flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-lg font-bold text-gray-900 dark:text-white">
          {t('common.appName')}
        </h1>
        <div className="flex items-center gap-1">
          <button
            onClick={handleAdd}
            className="p-2 rounded-lg text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30"
            title={t('todo.addNew')}
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={handleOpenSettings}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            title={t('common.settings')}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('active')}
          className={`
            flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium
            border-b-2 transition-colors
            ${
              activeTab === 'active'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }
          `}
        >
          <Bell className="w-4 h-4" />
          {t('todo.tabs.active')}
          {activeTodos.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400">
              {activeTodos.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`
            flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium
            border-b-2 transition-colors
            ${
              activeTab === 'past'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }
          `}
        >
          <CheckCircle2 className="w-4 h-4" />
          {t('todo.tabs.past')}
          {pastTodos.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
              {pastTodos.length}
            </span>
          )}
        </button>
      </div>

      {/* Todo list */}
      <div className="flex-1 overflow-y-auto p-3">
        <TodoList
          todos={currentTodos}
          onToggle={handleToggle}
          onClick={handleEdit}
          onDelete={handleDeleteClick}
          emptyMessage={
            activeTab === 'active'
              ? t('todo.noActiveTodos')
              : t('todo.noPastTodos')
          }
        />
      </div>

      {/* Footer */}
      <footer className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 text-center">
        <span className="text-xs text-gray-400">
          {activeTab === 'active'
            ? `${activeTodos.length} ${t('todo.title')}`
            : `${pastTodos.length} ${t('todo.tabs.past')}`}
        </span>
      </footer>

      {/* Delete confirmation modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mx-4 max-w-sm w-full shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {t('todo.deleteConfirm.title')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {t('todo.deleteConfirm.message')}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="
                  flex-1 py-2 px-4 rounded-lg
                  border border-gray-200 dark:border-gray-700
                  text-gray-700 dark:text-gray-300
                  hover:bg-gray-50 dark:hover:bg-gray-700
                "
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="
                  flex-1 py-2 px-4 rounded-lg
                  bg-red-500 hover:bg-red-600
                  text-white
                "
              >
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
