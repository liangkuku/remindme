/**
 * Store exports
 */

export {
  useTodoStore,
  selectTodos,
  selectActiveTodos,
  selectPastTodos,
  selectLoading as selectTodoLoading,
  selectError as selectTodoError,
  selectHydrated as selectTodoHydrated,
} from './todoStore'
export type { TodoStore, TodoState, TodoActions } from './todoStore'

export {
  useSettingsStore,
  selectSettings,
  selectTheme,
  selectLanguage,
  selectNotifications,
  selectLoading as selectSettingsLoading,
  selectHydrated as selectSettingsHydrated,
} from './settingsStore'
export type { SettingsStore, SettingsState, SettingsActions } from './settingsStore'

// Import stores directly for initialization
import { useTodoStore } from './todoStore'
import { useSettingsStore } from './settingsStore'

/**
 * Initialize all stores by hydrating from storage
 * Call this once when the app starts
 */
export async function initializeStores(): Promise<void> {
  await Promise.all([
    useTodoStore.getState().hydrate(),
    useSettingsStore.getState().hydrate(),
  ])
}
