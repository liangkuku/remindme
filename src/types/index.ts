/**
 * Types for RemindMe Chrome Extension
 */

// ============================================
// Reminder Types (Task 2.4)
// ============================================

/** Fixed time reminder - triggers at a specific datetime */
export interface FixedReminder {
  type: 'fixed'
  /** Target timestamp in UTC milliseconds */
  time: number
  /** Next trigger timestamp in UTC milliseconds */
  nextTrigger: number
}

/** Relative time reminder - triggers after a delay from creation */
export interface RelativeReminder {
  type: 'relative'
  /** Delay in milliseconds from creation time */
  delay: number
  /** Next trigger timestamp in UTC milliseconds */
  nextTrigger: number
}

/** Recurring reminder - triggers on a schedule */
export interface RecurringReminder {
  type: 'recurring'
  /** Simplified cron expression (e.g., "0 9 * * *" for daily at 9am) */
  cron: string
  /** Next trigger timestamp in UTC milliseconds */
  nextTrigger: number
}

/** Union type for all reminder types */
export type Reminder = FixedReminder | RelativeReminder | RecurringReminder

// ============================================
// Todo Types (Task 2.1)
// ============================================

/** Priority levels for todos */
export type Priority = 'high' | 'medium' | 'low'

/** Todo lifecycle status */
export type TodoStatus = 'active' | 'past'

/** Main Todo interface */
export interface Todo {
  /** Unique identifier (UUID) */
  id: string
  /** Todo title (required, max 100 chars) */
  title: string
  /** Optional description (max 500 chars) */
  description?: string
  /** Priority level */
  priority: Priority
  /** Tags for categorization */
  tags: string[]
  /** Whether the todo is marked as completed */
  completed: boolean
  /** Creation timestamp in UTC milliseconds */
  createdAt: number
  /** Reminder configuration */
  reminder: Reminder
  /** Lifecycle status: active (pending/upcoming) or past (completed/expired) */
  status: TodoStatus
  /** Last notification timestamp in UTC milliseconds */
  notifiedAt?: number
}

/** Input for creating a new todo (id, createdAt, status generated automatically) */
export type CreateTodoInput = Omit<Todo, 'id' | 'createdAt' | 'status'>

/** Input for updating a todo */
export type UpdateTodoInput = Partial<Omit<Todo, 'id' | 'createdAt'>>

// ============================================
// Settings Types (Task 2.2)
// ============================================

/** Notification channel settings */
export interface NotificationSettings {
  /** Show system popup notifications */
  popup: boolean
  /** Show badge on extension icon */
  badge: boolean
  /** Play sound on notification */
  sound: boolean
}

/** Theme options */
export type Theme = 'light' | 'dark' | 'system'

/** Supported languages */
export type Language = 'zh-CN' | 'en-US'

/** Keyboard shortcuts configuration (display only, Chrome manages actual shortcuts) */
export interface ShortcutSettings {
  /** Shortcut to open popup */
  openPopup: string
  /** Shortcut for quick add */
  quickAdd: string
}

/** Main Settings interface */
export interface Settings {
  /** Notification preferences */
  notifications: NotificationSettings
  /** Theme preference */
  theme: Theme
  /** Language preference */
  language: Language
  /** Keyboard shortcuts (read-only from chrome://extensions/shortcuts) */
  shortcuts: ShortcutSettings
}

// ============================================
// Default Values (Task 2.3)
// ============================================

/** Default notification settings */
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  popup: true,
  badge: true,
  sound: true,
}

/** Default shortcut settings */
export const DEFAULT_SHORTCUT_SETTINGS: ShortcutSettings = {
  openPopup: 'Alt+Shift+R',
  quickAdd: 'Alt+Shift+A',
}

/** Default settings */
export const DEFAULT_SETTINGS: Settings = {
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  theme: 'system',
  language: 'zh-CN',
  shortcuts: DEFAULT_SHORTCUT_SETTINGS,
}

// ============================================
// Storage Types
// ============================================

/** Storage keys */
export const STORAGE_KEYS = {
  TODOS: 'todos',
  SETTINGS: 'settings',
} as const

/** Storage data structure */
export interface StorageData {
  [STORAGE_KEYS.TODOS]: Todo[]
  [STORAGE_KEYS.SETTINGS]: Settings
}

/** Storage limits */
export const STORAGE_LIMITS = {
  /** Maximum number of todos */
  MAX_TODOS: 200,
  /** Warning threshold in bytes (80KB) */
  SIZE_WARNING: 80 * 1024,
  /** Maximum size in bytes (100KB) */
  SIZE_MAX: 100 * 1024,
  /** Debounce delay for writes in milliseconds */
  WRITE_DEBOUNCE: 500,
} as const

// ============================================
// Utility Types
// ============================================

/** Helper to get reminder type */
export type ReminderType = Reminder['type']

/** Type guard for fixed reminder */
export function isFixedReminder(reminder: Reminder): reminder is FixedReminder {
  return reminder.type === 'fixed'
}

/** Type guard for relative reminder */
export function isRelativeReminder(reminder: Reminder): reminder is RelativeReminder {
  return reminder.type === 'relative'
}

/** Type guard for recurring reminder */
export function isRecurringReminder(reminder: Reminder): reminder is RecurringReminder {
  return reminder.type === 'recurring'
}
