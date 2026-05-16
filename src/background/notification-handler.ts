/**
 * Notification Action Handler
 * Handles user interactions with notifications
 */

import type { Todo } from '@/types'
import * as storage from '@/storage'
import { snoozeReminder } from '@/utils/reminder'
import {
  clearNotification,
  stopNotificationSound,
  parseNotificationButtonAction,
  parseNotificationClickAction,
  type NotificationAction,
} from '@/utils/notification'
import { refreshBadgeIfEnabled } from './badge-manager'
import { createTodoAlarm } from './alarm-manager'

/**
 * Handle notification button click
 */
export async function handleNotificationButtonClick(
  notificationId: string,
  buttonIndex: number
): Promise<void> {
  const action = parseNotificationButtonAction(notificationId, buttonIndex)
  await handleNotificationAction(action)
  await clearNotification(notificationId)
}

/**
 * Handle notification body click
 */
export async function handleNotificationClick(notificationId: string): Promise<void> {
  const action = parseNotificationClickAction(notificationId)
  await handleNotificationAction(action)
  await clearNotification(notificationId)
}

/**
 * Process notification action
 */
async function handleNotificationAction(action: NotificationAction): Promise<void> {
  const todos = await storage.getTodos()
  const todoIndex = todos.findIndex((t) => t.id === action.todoId)

  if (todoIndex === -1) {
    console.warn('[Background] Todo not found for notification action:', action.todoId)
    return
  }

  const todo = todos[todoIndex]

  switch (action.type) {
    case 'complete':
      await handleComplete(todos, todoIndex, todo)
      break

    case 'snooze':
      await handleSnooze(todos, todoIndex, todo, action.snoozeMinutes)
      break

    case 'click':
      await handleClick(action.todoId)
      break
  }
}

/**
 * Handle complete action
 */
async function handleComplete(
  todos: Todo[],
  todoIndex: number,
  todo: Todo
): Promise<void> {
  // Stop the notification sound
  await stopNotificationSound()
  
  // Mark as completed and move to past
  todos[todoIndex] = {
    ...todo,
    completed: true,
    status: 'past',
  }
  await storage.set('todos', todos)

  // Update badge
  await refreshBadgeIfEnabled()
}

/**
 * Handle snooze action
 */
async function handleSnooze(
  todos: Todo[],
  todoIndex: number,
  todo: Todo,
  snoozeMinutes?: number
): Promise<void> {
  // Stop the notification sound
  await stopNotificationSound()
  
  // Snooze the reminder
  const minutes = snoozeMinutes || 15
  const updatedTodo: Todo = {
    ...todo,
    reminder: snoozeReminder(todo.reminder, minutes),
    notifiedAt: undefined, // Allow re-notification
  }
  todos[todoIndex] = updatedTodo
  await storage.set('todos', todos)
  
  // Create alarm for snoozed todo
  await createTodoAlarm(updatedTodo)
  
  // Update badge (snoozed todo is no longer overdue)
  await refreshBadgeIfEnabled()
}

/**
 * Handle click action - open popup with todo highlighted
 */
async function handleClick(todoId: string): Promise<void> {
  await chrome.storage.local.set({
    highlightTodoId: todoId,
    timestamp: Date.now(),
  })

  try {
    await chrome.action.openPopup()
  } catch {
    // Fallback: open options page or just log
    console.log('[Background] Could not open popup from notification click')
  }
}
