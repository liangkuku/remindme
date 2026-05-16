/**
 * Todo Store - Zustand state management for todos
 */

import { create } from 'zustand'
import {
  Todo,
  CreateTodoInput,
  UpdateTodoInput,
  STORAGE_LIMITS,
} from '@/types'
import * as storage from '@/storage'
import { recalculateNextTrigger } from '@/utils/reminder'

// ============================================
// Store Types
// ============================================

export interface TodoState {
  /** All todos */
  todos: Todo[]
  /** Loading state */
  loading: boolean
  /** Error message if any */
  error: string | null
  /** Whether the store has been hydrated from storage */
  hydrated: boolean
}

export interface TodoActions {
  /** Add a new todo */
  addTodo: (input: CreateTodoInput) => Promise<boolean>
  /** Update an existing todo */
  updateTodo: (id: string, input: UpdateTodoInput) => Promise<boolean>
  /** Delete a todo */
  deleteTodo: (id: string) => Promise<boolean>
  /** Toggle todo completion */
  toggleComplete: (id: string) => Promise<boolean>
  /** Mark todo as notified */
  markNotified: (id: string, notifiedAt?: number) => Promise<boolean>
  /** Update todo status (active/past) */
  updateStatus: (id: string, status: Todo['status']) => Promise<boolean>
  /** Clear all completed todos */
  clearCompleted: () => Promise<boolean>
  /** Hydrate store from storage */
  hydrate: () => Promise<void>
  /** Set error */
  setError: (error: string | null) => void
  /** Get active todos */
  getActiveTodos: () => Todo[]
  /** Get past todos */
  getPastTodos: () => Todo[]
  /** Get todos by tag */
  getTodosByTag: (tag: string) => Todo[]
  /** Get due todos (reminder triggered) */
  getDueTodos: () => Todo[]
}

export type TodoStore = TodoState & TodoActions

// ============================================
// Utility functions
// ============================================

function generateId(): string {
  return crypto.randomUUID()
}

function sortByPriorityAndTime(todos: Todo[]): Todo[] {
  const priorityOrder = { high: 0, medium: 1, low: 2 }
  return [...todos].sort((a, b) => {
    // First by priority
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (priorityDiff !== 0) return priorityDiff
    // Then by next trigger time
    return a.reminder.nextTrigger - b.reminder.nextTrigger
  })
}

// ============================================
// Store Implementation
// ============================================

export const useTodoStore = create<TodoStore>((set, get) => ({
  // Initial state
  todos: [],
  loading: false,
  error: null,
  hydrated: false,

  // Actions
  addTodo: async (input) => {
    const { todos } = get()

    console.log('[TodoStore] Adding todo:', {
      title: input.title,
      reminderType: input.reminder.type,
      nextTrigger: new Date(input.reminder.nextTrigger).toISOString(),
    })

    // Check limit
    if (todos.length >= STORAGE_LIMITS.MAX_TODOS) {
      set({
        error: `Maximum ${STORAGE_LIMITS.MAX_TODOS} todos reached. Please delete some todos first.`,
      })
      return false
    }

    // Recalculate nextTrigger at the time of saving (for relative reminders)
    // This ensures the trigger time is relative to "now", not when the form was opened
    const reminder = {
      ...input.reminder,
      nextTrigger: input.reminder.type === 'relative' 
        ? recalculateNextTrigger(input.reminder)
        : input.reminder.nextTrigger,
    }

    console.log('[TodoStore] Recalculated nextTrigger:', {
      original: new Date(input.reminder.nextTrigger).toISOString(),
      recalculated: new Date(reminder.nextTrigger).toISOString(),
    })

    const newTodo: Todo = {
      ...input,
      reminder,
      id: generateId(),
      createdAt: Date.now(),
      status: 'active',
    }

    console.log('[TodoStore] New todo created:', {
      id: newTodo.id,
      status: newTodo.status,
      nextTrigger: new Date(newTodo.reminder.nextTrigger).toISOString(),
    })

    const newTodos = sortByPriorityAndTime([...todos, newTodo])
    set({ todos: newTodos, error: null })

    // Persist to storage
    console.log('[TodoStore] Saving to storage, total todos:', newTodos.length)
    storage.saveTodos(newTodos)
    
    // Force flush to ensure immediate write
    await storage.flushWrites()
    console.log('[TodoStore] Storage flush completed')
    
    // Notify background script to create precise alarm
    try {
      await chrome.runtime.sendMessage({ 
        action: 'todoCreated', 
        todo: newTodo 
      })
      console.log('[TodoStore] Background notified for precise alarm')
    } catch (e) {
      // Background may not be listening, that's ok
      console.log('[TodoStore] Could not notify background:', e)
    }
    
    return true
  },

  updateTodo: async (id, input) => {
    const { todos } = get()
    const index = todos.findIndex((t) => t.id === id)

    if (index === -1) {
      set({ error: 'Todo not found' })
      return false
    }

    const updatedTodo = { ...todos[index], ...input }
    const newTodos = sortByPriorityAndTime([
      ...todos.slice(0, index),
      updatedTodo,
      ...todos.slice(index + 1),
    ])

    set({ todos: newTodos, error: null })
    storage.saveTodos(newTodos)
    return true
  },

  deleteTodo: async (id) => {
    const { todos } = get()
    const newTodos = todos.filter((t) => t.id !== id)

    if (newTodos.length === todos.length) {
      set({ error: 'Todo not found' })
      return false
    }

    set({ todos: newTodos, error: null })
    storage.saveTodos(newTodos)
    return true
  },

  toggleComplete: async (id) => {
    const { todos } = get()
    const todo = todos.find((t) => t.id === id)

    if (!todo) {
      set({ error: 'Todo not found' })
      return false
    }

    const newCompleted = !todo.completed
    // When completing a non-recurring todo, move it to past
    const newStatus: Todo['status'] =
      newCompleted && todo.reminder.type !== 'recurring' ? 'past' : todo.status

    // If completing a todo, stop any playing notification sound
    if (newCompleted) {
      try {
        await chrome.runtime.sendMessage({ action: 'stopSound' })
      } catch {
        // Ignore errors if background script is not ready
      }
    }

    const result = await get().updateTodo(id, {
      completed: newCompleted,
      status: newStatus,
    })

    // Refresh badge after todo is updated
    if (newCompleted && result) {
      try {
        // Flush pending writes to ensure storage is updated before refreshing badge
        await storage.flushWrites()
        await chrome.runtime.sendMessage({ action: 'refreshBadge' })
      } catch {
        // Ignore errors if background script is not ready
      }
    }

    return result
  },

  markNotified: async (id, notifiedAt = Date.now()) => {
    return get().updateTodo(id, { notifiedAt })
  },

  updateStatus: async (id, status) => {
    return get().updateTodo(id, { status })
  },

  clearCompleted: async () => {
    const { todos } = get()
    const newTodos = todos.filter((t) => !t.completed)

    set({ todos: newTodos, error: null })
    storage.saveTodos(newTodos)
    return true
  },

  hydrate: async () => {
    set({ loading: true })

    try {
      // Initialize storage with defaults if needed
      await storage.initializeStorage()

      // Load todos
      const todos = await storage.getTodos()
      set({
        todos: sortByPriorityAndTime(todos),
        loading: false,
        hydrated: true,
        error: null,
      })

      // Listen for external changes (cross-tab sync)
      storage.listen('todos', (newTodos) => {
        if (newTodos) {
          set({ todos: sortByPriorityAndTime(newTodos) })
        }
      })
    } catch (err) {
      set({
        loading: false,
        hydrated: true,
        error: err instanceof Error ? err.message : 'Failed to load todos',
      })
    }
  },

  setError: (error) => set({ error }),

  // Getters
  getActiveTodos: () => {
    return get().todos.filter((t) => t.status === 'active')
  },

  getPastTodos: () => {
    return get().todos.filter((t) => t.status === 'past')
  },

  getTodosByTag: (tag) => {
    return get().todos.filter((t) => t.tags.includes(tag))
  },

  getDueTodos: () => {
    const now = Date.now()
    return get()
      .todos.filter(
        (t) =>
          t.status === 'active' &&
          !t.completed &&
          t.reminder.nextTrigger <= now &&
          !t.notifiedAt
      )
  },
}))

// ============================================
// Selectors (for performance optimization)
// ============================================

export const selectTodos = (state: TodoStore) => state.todos
export const selectActiveTodos = (state: TodoStore) =>
  state.todos.filter((t) => t.status === 'active')
export const selectPastTodos = (state: TodoStore) =>
  state.todos.filter((t) => t.status === 'past')
export const selectLoading = (state: TodoStore) => state.loading
export const selectError = (state: TodoStore) => state.error
export const selectHydrated = (state: TodoStore) => state.hydrated
