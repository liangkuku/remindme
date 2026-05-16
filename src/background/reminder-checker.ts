/**
 * Reminder Checker
 * Handles scanning and processing of due reminders
 */

import type { Todo, Settings } from '@/types'
import * as storage from '@/storage'
import { isReminderDue, updateReminderAfterNotification } from '@/utils/reminder'
import {
  createNotification,
  playNotificationSound,
} from '@/utils/notification'
import { REPEAT_NOTIFICATION_INTERVAL_MS, OFFSCREEN_TIMER_THRESHOLD_MS } from './constants'
import { scheduleOffscreenTimer } from './offscreen-manager'
import { refreshBadgeIfEnabled } from './badge-manager'

/**
 * Scan todos and find items that are due for notification
 */
export async function findDueTodos(): Promise<Todo[]> {
  const todos = await storage.getTodos()
  const now = Date.now()

  console.log('[Background] Scanning todos:', {
    totalCount: todos.length,
    now: new Date(now).toISOString(),
  })

  const dueTodos = todos.filter((todo) => {
    // Must be active and not completed
    if (todo.status !== 'active' || todo.completed) {
      return false
    }

    // Must not have been notified recently (within repeat interval)
    if (todo.notifiedAt && (now - todo.notifiedAt) < REPEAT_NOTIFICATION_INTERVAL_MS) {
      console.log('[Background] Skipped:', todo.title, '- notified recently')
      return false
    }

    // Check if reminder is due
    const isDue = isReminderDue(todo.reminder)
    
    // Log active todos with timing info
    console.log('[Background] Active todo:', todo.title, {
      nextTrigger: new Date(todo.reminder.nextTrigger).toISOString(),
      now: new Date(now).toISOString(),
      diffSeconds: Math.round((todo.reminder.nextTrigger - now) / 1000),
      isDue,
    })
    
    return isDue
  })

  return dueTodos
}

/**
 * Process a due todo: send notification and update status
 */
export async function processDueTodo(todo: Todo, settings: Settings): Promise<void> {
  const now = Date.now()
  
  console.log('[Background] Processing due todo:', {
    id: todo.id,
    title: todo.title,
    nextTrigger: new Date(todo.reminder.nextTrigger).toISOString(),
    settings: settings.notifications,
  })

  // Send system notification if enabled
  if (settings.notifications.popup) {
    console.log('[Background] Sending popup notification...')
    try {
      await createNotification({
        todoId: todo.id,
        title: todo.title,
        description: todo.description,
        nextTrigger: todo.reminder.nextTrigger,
        priority: todo.priority,
      })
      console.log('[Background] Notification created successfully')
    } catch (error) {
      console.error('[Background] Failed to create notification:', error)
    }
  } else {
    console.log('[Background] Popup notifications disabled')
  }

  // Play sound if enabled
  if (settings.notifications.sound) {
    console.log('[Background] Playing notification sound...')
    await playNotificationSound()
  } else {
    console.log('[Background] Sound notifications disabled')
  }

  // Update todo in storage
  const todos = await storage.getTodos()
  const todoIndex = todos.findIndex((t) => t.id === todo.id)

  if (todoIndex === -1) {
    return // Todo was deleted
  }

  const updatedTodo = { ...todos[todoIndex] }
  updatedTodo.notifiedAt = now

  // Handle based on reminder type
  if (todo.reminder.type === 'recurring') {
    // Recurring: calculate next trigger, keep active
    updatedTodo.reminder = updateReminderAfterNotification(todo.reminder)
    updatedTodo.notifiedAt = undefined // Reset for next cycle
  }
  // For fixed/relative reminders: keep status as 'active' until user marks complete
  // This allows the badge to show the count of triggered but unhandled reminders

  todos[todoIndex] = updatedTodo
  await storage.set('todos', todos)
}

/**
 * Main reminder check - runs every minute (backup)
 * Also sets up offscreen timers for todos coming due soon
 */
export async function checkReminders(): Promise<void> {
  console.log('[Background] Checking reminders...')

  const settings = await storage.getSettings()
  const todos = await storage.getTodos()
  const now = Date.now()
  
  // Find due todos
  const dueTodos = await findDueTodos()

  console.log(`[Background] Found ${dueTodos.length} due todos`)

  // Process each due todo
  for (const todo of dueTodos) {
    await processDueTodo(todo, settings)
  }
  
  // Also check for todos coming due within the threshold
  // and ensure they have offscreen timers set up
  const upcomingTodos = todos.filter((todo) => {
    if (todo.status !== 'active' || todo.completed) return false
    if (todo.notifiedAt && (now - todo.notifiedAt) < REPEAT_NOTIFICATION_INTERVAL_MS) return false
    
    const delay = todo.reminder.nextTrigger - now
    // Coming due within threshold but not yet due
    return delay > 0 && delay < OFFSCREEN_TIMER_THRESHOLD_MS
  })
  
  if (upcomingTodos.length > 0) {
    console.log(`[Background] Setting up offscreen timers for ${upcomingTodos.length} upcoming todos`)
    for (const todo of upcomingTodos) {
      const delay = todo.reminder.nextTrigger - now
      await scheduleOffscreenTimer(todo.id, delay)
    }
  }

  // Update badge
  await refreshBadgeIfEnabled()
}

/**
 * Handle precise todo alarm trigger
 */
export async function handlePreciseTodoAlarm(todoId: string): Promise<void> {
  const todos = await storage.getTodos()
  const todo = todos.find(t => t.id === todoId)
  
  if (!todo) {
    console.log('[Background] Todo not found for alarm:', todoId)
    return
  }
  
  // Check if todo is still active and not completed
  if (todo.status !== 'active' || todo.completed) {
    console.log('[Background] Todo no longer active:', todo.title)
    return
  }
  
  // Check if already notified recently
  const now = Date.now()
  if (todo.notifiedAt && (now - todo.notifiedAt) < REPEAT_NOTIFICATION_INTERVAL_MS) {
    console.log('[Background] Todo already notified recently:', todo.title)
    return
  }
  
  console.log('[Background] Processing precise alarm for:', todo.title)
  
  const settings = await storage.getSettings()
  await processDueTodo(todo, settings)
  
  // Update badge
  await refreshBadgeIfEnabled()
}
