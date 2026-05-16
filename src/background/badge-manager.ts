/**
 * Badge Manager
 * Handles extension badge updates
 */

import * as storage from '@/storage'
import { updateBadge, clearBadge } from '@/utils/notification'

/**
 * Get count of overdue/due items for badge
 */
export async function getOverdueCount(): Promise<number> {
  const todos = await storage.getTodos()
  const now = Date.now()

  return todos.filter((todo) => {
    return (
      todo.status === 'active' &&
      !todo.completed &&
      todo.reminder.nextTrigger <= now
    )
  }).length
}

/**
 * Refresh badge count if badge notifications are enabled
 */
export async function refreshBadgeIfEnabled(): Promise<void> {
  const settings = await storage.getSettings()
  if (settings.notifications.badge) {
    const overdueCount = await getOverdueCount()
    await updateBadge(overdueCount)
  } else {
    await clearBadge()
  }
}
