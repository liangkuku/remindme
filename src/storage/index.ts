/**
 * Chrome Sync Storage wrapper with debouncing, validation, and sync capabilities
 */

import {
  StorageData,
  STORAGE_KEYS,
  STORAGE_LIMITS,
  Todo,
  Settings,
  DEFAULT_SETTINGS,
} from '@/types'

// ============================================
// Debounce utility
// ============================================

type DebouncedFunction<T extends unknown[]> = {
  (...args: T): void
  cancel: () => void
}

function debounce<T extends unknown[]>(
  fn: (...args: T) => void,
  delay: number
): DebouncedFunction<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null

  const debounced = (...args: T) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    timeoutId = setTimeout(() => {
      fn(...args)
      timeoutId = null
    }, delay)
  }

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
  }

  return debounced
}

// ============================================
// Storage size utilities (Task 3.3)
// ============================================

/**
 * Calculate approximate storage size for data
 */
function calculateStorageSize(data: unknown): number {
  return new Blob([JSON.stringify(data)]).size
}

export interface StorageSizeInfo {
  /** Current size in bytes */
  currentSize: number
  /** Maximum allowed size in bytes */
  maxSize: number
  /** Warning threshold in bytes */
  warningSize: number
  /** Percentage of storage used */
  usagePercent: number
  /** Whether storage is at warning level */
  isWarning: boolean
  /** Whether storage is at or over limit */
  isBlocked: boolean
}

/**
 * Get storage size information
 */
export async function getStorageSizeInfo(): Promise<StorageSizeInfo> {
  const data = await chrome.storage.sync.get(null)
  const currentSize = calculateStorageSize(data)

  return {
    currentSize,
    maxSize: STORAGE_LIMITS.SIZE_MAX,
    warningSize: STORAGE_LIMITS.SIZE_WARNING,
    usagePercent: Math.round((currentSize / STORAGE_LIMITS.SIZE_MAX) * 100),
    isWarning: currentSize >= STORAGE_LIMITS.SIZE_WARNING,
    isBlocked: currentSize >= STORAGE_LIMITS.SIZE_MAX,
  }
}

// ============================================
// Storage validation (Task 3.3, 3.4)
// ============================================

export interface ValidationResult {
  valid: boolean
  error?: string
}

/**
 * Validate todos count limit
 */
export function validateTodosCount(todos: Todo[]): ValidationResult {
  if (todos.length > STORAGE_LIMITS.MAX_TODOS) {
    return {
      valid: false,
      error: `Maximum ${STORAGE_LIMITS.MAX_TODOS} todos allowed. Please delete some completed todos.`,
    }
  }
  return { valid: true }
}

/**
 * Validate storage size before write
 */
export async function validateStorageSize(
  newData: Partial<StorageData>
): Promise<ValidationResult> {
  // Get current data
  const currentData = await chrome.storage.sync.get(null)

  // Merge with new data
  const mergedData = { ...currentData, ...newData }

  // Calculate size
  const size = calculateStorageSize(mergedData)

  if (size >= STORAGE_LIMITS.SIZE_MAX) {
    return {
      valid: false,
      error: `Storage limit exceeded (${Math.round(size / 1024)}KB / ${Math.round(STORAGE_LIMITS.SIZE_MAX / 1024)}KB). Please delete some todos.`,
    }
  }

  if (size >= STORAGE_LIMITS.SIZE_WARNING) {
    console.warn(
      `[Storage] Warning: Storage usage at ${Math.round((size / STORAGE_LIMITS.SIZE_MAX) * 100)}%`
    )
  }

  return { valid: true }
}

// ============================================
// Core Storage API (Task 3.1)
// ============================================

/**
 * Get value from Chrome Sync Storage
 */
export async function get<K extends keyof StorageData>(
  key: K
): Promise<StorageData[K] | undefined> {
  const result = await chrome.storage.sync.get(key)
  return result[key]
}

/**
 * Get multiple values from Chrome Sync Storage
 */
export async function getMultiple<K extends keyof StorageData>(
  keys: K[]
): Promise<Partial<Pick<StorageData, K>>> {
  return chrome.storage.sync.get(keys) as Promise<Partial<Pick<StorageData, K>>>
}

/**
 * Get all storage data
 */
export async function getAll(): Promise<Partial<StorageData>> {
  return chrome.storage.sync.get(null) as Promise<Partial<StorageData>>
}

/**
 * Set value in Chrome Sync Storage (with validation)
 */
export async function set<K extends keyof StorageData>(
  key: K,
  value: StorageData[K]
): Promise<ValidationResult> {
  // Validate todos count if setting todos
  if (key === STORAGE_KEYS.TODOS) {
    const todosValidation = validateTodosCount(value as Todo[])
    if (!todosValidation.valid) {
      return todosValidation
    }
  }

  // Validate storage size
  const sizeValidation = await validateStorageSize({ [key]: value })
  if (!sizeValidation.valid) {
    return sizeValidation
  }

  // Write to storage
  await chrome.storage.sync.set({ [key]: value })
  return { valid: true }
}

/**
 * Set multiple values in Chrome Sync Storage (with validation)
 */
export async function setMultiple(
  data: Partial<StorageData>
): Promise<ValidationResult> {
  // Validate todos count if present
  if (data[STORAGE_KEYS.TODOS]) {
    const todosValidation = validateTodosCount(data[STORAGE_KEYS.TODOS] as Todo[])
    if (!todosValidation.valid) {
      return todosValidation
    }
  }

  // Validate storage size
  const sizeValidation = await validateStorageSize(data)
  if (!sizeValidation.valid) {
    return sizeValidation
  }

  // Write to storage
  await chrome.storage.sync.set(data)
  return { valid: true }
}

/**
 * Remove key from storage
 */
export async function remove(key: keyof StorageData): Promise<void> {
  await chrome.storage.sync.remove(key)
}

/**
 * Clear all storage
 */
export async function clear(): Promise<void> {
  await chrome.storage.sync.clear()
}

// ============================================
// Debounced write (Task 3.2)
// ============================================

/** Pending writes to be flushed */
const pendingWrites: Partial<StorageData> = {}

/**
 * Internal flush function
 */
async function flushPendingWrites(): Promise<void> {
  const dataToWrite = { ...pendingWrites }

  // Clear pending writes
  Object.keys(pendingWrites).forEach((key) => {
    delete pendingWrites[key as keyof StorageData]
  })

  if (Object.keys(dataToWrite).length === 0) {
    return
  }

  const result = await setMultiple(dataToWrite)
  if (!result.valid) {
    console.error('[Storage] Failed to write:', result.error)
  }
}

/**
 * Debounced flush function
 */
const debouncedFlush = debounce(flushPendingWrites, STORAGE_LIMITS.WRITE_DEBOUNCE)

/**
 * Queue a write operation with debouncing
 * Multiple writes within the debounce window will be batched
 */
export function queueWrite<K extends keyof StorageData>(
  key: K,
  value: StorageData[K]
): void {
  pendingWrites[key] = value
  debouncedFlush()
}

/**
 * Force flush any pending writes immediately
 */
export async function flushWrites(): Promise<void> {
  debouncedFlush.cancel()
  await flushPendingWrites()
}

// ============================================
// Change listeners (Task 3.5)
// ============================================

export type StorageChangeCallback<K extends keyof StorageData> = (
  newValue: StorageData[K] | undefined,
  oldValue: StorageData[K] | undefined
) => void

type ListenerEntry = {
  key: keyof StorageData
  callback: StorageChangeCallback<keyof StorageData>
}

const listeners: ListenerEntry[] = []
let chromeListenerRegistered = false

/**
 * Internal Chrome storage change handler
 */
function handleStorageChange(
  changes: { [key: string]: chrome.storage.StorageChange },
  areaName: string
): void {
  // Only handle sync storage changes
  if (areaName !== 'sync') {
    return
  }

  listeners.forEach(({ key, callback }) => {
    if (changes[key]) {
      callback(changes[key].newValue, changes[key].oldValue)
    }
  })
}

/**
 * Register Chrome storage listener if not already registered
 */
function ensureChromeListenerRegistered(): void {
  if (!chromeListenerRegistered) {
    chrome.storage.onChanged.addListener(handleStorageChange)
    chromeListenerRegistered = true
  }
}

/**
 * Listen for changes to a specific storage key
 * Enables cross-tab synchronization
 */
export function listen<K extends keyof StorageData>(
  key: K,
  callback: StorageChangeCallback<K>
): () => void {
  ensureChromeListenerRegistered()

  const entry: ListenerEntry = {
    key,
    callback: callback as StorageChangeCallback<keyof StorageData>,
  }
  listeners.push(entry)

  // Return unsubscribe function
  return () => {
    const index = listeners.indexOf(entry)
    if (index > -1) {
      listeners.splice(index, 1)
    }
  }
}

// ============================================
// Initialization helpers
// ============================================

/**
 * Initialize storage with default values if not present
 */
export async function initializeStorage(): Promise<void> {
  const data = await getAll()

  const updates: Partial<StorageData> = {}

  // Initialize todos if not present
  if (!data[STORAGE_KEYS.TODOS]) {
    updates[STORAGE_KEYS.TODOS] = []
  }

  // Initialize settings if not present
  if (!data[STORAGE_KEYS.SETTINGS]) {
    updates[STORAGE_KEYS.SETTINGS] = DEFAULT_SETTINGS
  }

  if (Object.keys(updates).length > 0) {
    await setMultiple(updates)
  }
}

/**
 * Get todos from storage
 */
export async function getTodos(): Promise<Todo[]> {
  return (await get(STORAGE_KEYS.TODOS)) || []
}

/**
 * Get settings from storage
 */
export async function getSettings(): Promise<Settings> {
  return (await get(STORAGE_KEYS.SETTINGS)) || DEFAULT_SETTINGS
}

/**
 * Save todos to storage (debounced)
 */
export function saveTodos(todos: Todo[]): void {
  queueWrite(STORAGE_KEYS.TODOS, todos)
}

/**
 * Save settings to storage (debounced)
 */
export function saveSettings(settings: Settings): void {
  queueWrite(STORAGE_KEYS.SETTINGS, settings)
}

// ============================================
// Export/Import helpers
// ============================================

export interface ExportData {
  version: string
  exportedAt: string
  todos: Todo[]
  settings: Settings
}

/**
 * Export all data as JSON
 */
export async function exportData(): Promise<ExportData> {
  const todos = await getTodos()
  const settings = await getSettings()

  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    todos,
    settings,
  }
}

/**
 * Import data from JSON (validates before importing)
 */
export async function importData(
  data: ExportData
): Promise<ValidationResult> {
  // Basic validation
  if (!data || !Array.isArray(data.todos)) {
    return { valid: false, error: 'Invalid data format' }
  }

  // Validate todos count
  const countValidation = validateTodosCount(data.todos)
  if (!countValidation.valid) {
    return countValidation
  }

  // Validate size
  const sizeValidation = await validateStorageSize({
    [STORAGE_KEYS.TODOS]: data.todos,
    [STORAGE_KEYS.SETTINGS]: data.settings || DEFAULT_SETTINGS,
  })
  if (!sizeValidation.valid) {
    return sizeValidation
  }

  // Write data
  await setMultiple({
    [STORAGE_KEYS.TODOS]: data.todos,
    [STORAGE_KEYS.SETTINGS]: data.settings || DEFAULT_SETTINGS,
  })

  return { valid: true }
}
