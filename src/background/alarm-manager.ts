/**
 * Alarm Manager
 * Handles chrome.alarms for todo scheduling
 */

import type { Todo } from '@/types'
import * as storage from '@/storage'
import {
  ALARM_NAME,
  ALARM_INTERVAL_MINUTES,
  TODO_ALARM_PREFIX,
  OFFSCREEN_TIMER_THRESHOLD_MS,
} from './constants'
import { scheduleOffscreenTimer, cancelOffscreenTimer } from './offscreen-manager'

/**
 * Setup recurring alarm for reminder checks (backup)
 */
export async function setupBackupAlarm(): Promise<void> {
  // Clear existing alarm if any
  await chrome.alarms.clear(ALARM_NAME)

  // Create new recurring alarm
  chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: 0, // Start immediately
    periodInMinutes: ALARM_INTERVAL_MINUTES,
  })

  console.log('[Background] Backup alarm setup complete - checking every minute')
}

/**
 * Create a precise alarm for a specific todo
 * Uses hybrid approach: offscreen timer for short delays, chrome.alarms for long delays
 */
export async function createTodoAlarm(todo: Todo): Promise<void> {
  const alarmName = `${TODO_ALARM_PREFIX}${todo.id}`
  const triggerTime = todo.reminder.nextTrigger
  const now = Date.now()
  const delayMs = triggerTime - now
  
  console.log('[Background] createTodoAlarm called:', {
    title: todo.title,
    alarmName,
    triggerTime: new Date(triggerTime).toISOString(),
    now: new Date(now).toISOString(),
    delayMs,
    delaySeconds: Math.round(delayMs / 1000),
    useOffscreen: delayMs > 0 && delayMs < OFFSCREEN_TIMER_THRESHOLD_MS,
  })
  
  // Only create alarm if trigger time is in the future
  if (delayMs <= 0) {
    console.log('[Background] Trigger time already passed, skipping alarm')
    return
  }
  
  // Clear any existing chrome alarm for this todo
  await chrome.alarms.clear(alarmName)
  
  // Use hybrid approach based on delay duration
  if (delayMs < OFFSCREEN_TIMER_THRESHOLD_MS) {
    // Short delay: use offscreen timer for precision
    await scheduleOffscreenTimer(todo.id, delayMs)
  } else {
    // Long delay: use chrome.alarms (more resource efficient)
    // The periodic checkReminders() will set up offscreen timer when it gets close
    chrome.alarms.create(alarmName, {
      when: triggerTime,
    })
    
    console.log('[Background] Chrome alarm created:', {
      alarmName,
      triggerTime: new Date(triggerTime).toISOString(),
    })
  }
}

/**
 * Clear alarm for a specific todo
 */
export async function clearTodoAlarm(todoId: string): Promise<void> {
  const alarmName = `${TODO_ALARM_PREFIX}${todoId}`
  await chrome.alarms.clear(alarmName)
  await cancelOffscreenTimer(todoId)
}

/**
 * Setup alarms for all active todos
 */
export async function setupAllTodoAlarms(): Promise<void> {
  const todos = await storage.getTodos()
  const activeTodos = todos.filter(t => t.status === 'active' && !t.completed)
  
  console.log('[Background] Setting up alarms for', activeTodos.length, 'active todos')
  
  for (const todo of activeTodos) {
    await createTodoAlarm(todo)
  }
}

/**
 * Check if alarm name is for the backup alarm
 */
export function isBackupAlarm(alarmName: string): boolean {
  return alarmName === ALARM_NAME
}

/**
 * Check if alarm name is for a todo alarm and extract the todo ID
 */
export function parseTodoAlarmId(alarmName: string): string | null {
  if (alarmName.startsWith(TODO_ALARM_PREFIX)) {
    return alarmName.substring(TODO_ALARM_PREFIX.length)
  }
  return null
}
