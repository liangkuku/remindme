/**
 * RemindMe Background Service Worker
 * 
 * Responsibilities:
 * - chrome.alarms polling for due reminders
 * - Notification triggering and handling
 * - Context menu management
 * - Badge updates
 */

import type { Todo } from '@/types'
import * as storage from '@/storage'
import { stopNotificationSound, updateBadge } from '@/utils/notification'
import {
  setupBackupAlarm,
  createTodoAlarm,
  clearTodoAlarm,
  setupAllTodoAlarms,
  isBackupAlarm,
  parseTodoAlarmId,
} from './alarm-manager'
import { getOverdueCount } from './badge-manager'
import { registerContextMenu, handleContextMenuClick } from './context-menu'
import { checkReminders, handlePreciseTodoAlarm } from './reminder-checker'
import {
  handleNotificationButtonClick,
  handleNotificationClick,
} from './notification-handler'

// ============================================
// Event Listeners
// ============================================

// Extension installed/updated
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[Background] Extension installed/updated:', details.reason)

  // Initialize storage with defaults
  await storage.initializeStorage()

  // Setup backup alarm
  await setupBackupAlarm()
  
  // Setup precise alarms for all active todos
  await setupAllTodoAlarms()

  // Register context menu
  await registerContextMenu()

  // Initial reminder check
  await checkReminders()
})

// Browser starts (extension already installed)
chrome.runtime.onStartup.addListener(async () => {
  console.log('[Background] Browser started')

  // Setup backup alarm (in case it was lost)
  await setupBackupAlarm()
  
  // Setup precise alarms for all active todos
  await setupAllTodoAlarms()

  // Register context menu
  await registerContextMenu()

  // Initial reminder check
  await checkReminders()
})

// Alarm triggered
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log('[Background] Alarm triggered:', alarm.name)
  
  if (isBackupAlarm(alarm.name)) {
    // Backup periodic check
    await checkReminders()
  } else {
    // Precise todo alarm
    const todoId = parseTodoAlarmId(alarm.name)
    if (todoId) {
      console.log('[Background] Precise alarm for todo:', todoId)
      await handlePreciseTodoAlarm(todoId)
    }
  }
})

// Context menu clicked
chrome.contextMenus.onClicked.addListener(handleContextMenuClick)

// Notification button clicked
chrome.notifications.onButtonClicked.addListener(handleNotificationButtonClick)

// Notification body clicked
chrome.notifications.onClicked.addListener(handleNotificationClick)

// Message from popup or other contexts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'refreshBadge') {
    getOverdueCount().then(async (count) => {
      const settings = await storage.getSettings()
      if (settings.notifications.badge) {
        await updateBadge(count)
      }
      sendResponse({ success: true })
    })
    return true // Will respond asynchronously
  }

  if (message.action === 'checkReminders') {
    checkReminders().then(() => {
      sendResponse({ success: true })
    })
    return true
  }
  
  // Handle stop sound request from popup
  if (message.action === 'stopSound') {
    stopNotificationSound().then(() => {
      sendResponse({ success: true })
    })
    return true
  }
  
  // Handle offscreen timer fired - this is the precise timer callback
  if (message.action === 'offscreenTimerFired') {
    const todoId = message.todoId as string
    console.log('[Background] Offscreen timer fired for todo:', todoId)
    handlePreciseTodoAlarm(todoId).then(() => {
      sendResponse({ success: true })
    })
    return true
  }
  
  // Handle todo created/updated - create precise alarm
  if (message.action === 'todoCreated' || message.action === 'todoUpdated') {
    const todo = message.todo as Todo
    if (todo && todo.status === 'active' && !todo.completed) {
      createTodoAlarm(todo).then(() => {
        sendResponse({ success: true })
      })
    } else {
      sendResponse({ success: true })
    }
    return true
  }
  
  // Handle todo deleted - clear alarm
  if (message.action === 'todoDeleted') {
    clearTodoAlarm(message.todoId).then(() => {
      sendResponse({ success: true })
    })
    return true
  }
})

// Listen for storage changes to detect new/updated todos
chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== 'sync' || !changes.todos) {
    return
  }
  
  const oldTodos: Todo[] = changes.todos.oldValue || []
  const newTodos: Todo[] = changes.todos.newValue || []
  
  console.log('[Background] Storage changed, checking for new/updated todos')
  
  // Find new or updated active todos and create alarms for them
  for (const todo of newTodos) {
    if (todo.status !== 'active' || todo.completed) {
      continue
    }
    
    const oldTodo = oldTodos.find(t => t.id === todo.id)
    
    // If this is a new todo or the nextTrigger changed, create alarm
    if (!oldTodo || oldTodo.reminder.nextTrigger !== todo.reminder.nextTrigger) {
      console.log('[Background] Creating alarm for new/updated todo:', todo.title)
      await createTodoAlarm(todo)
    }
  }
  
  // Find deleted todos and clear their alarms
  for (const oldTodo of oldTodos) {
    const stillExists = newTodos.find(t => t.id === oldTodo.id)
    if (!stillExists) {
      console.log('[Background] Clearing alarm for deleted todo:', oldTodo.title)
      await clearTodoAlarm(oldTodo.id)
    }
  }
})

// Log that service worker is loaded
console.log('[Background] RemindMe service worker loaded')

export {}
