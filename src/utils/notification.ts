/**
 * Notification System
 * Handles Chrome notifications, badge updates, and sound playback
 */

import type { Todo } from '@/types'
import { formatLocalTime } from './reminder'

// ============================================
// Constants
// ============================================

const DEFAULT_SNOOZE_MINUTES = 15

// Notification button indices
export const NOTIFICATION_BUTTONS = {
  COMPLETE: 0,
  SNOOZE: 1,
} as const

// ============================================
// Task 7.1: Chrome Notifications
// ============================================

export interface NotificationOptions {
  todoId: string
  title: string
  description?: string
  nextTrigger: number
  priority: Todo['priority']
}

/**
 * Create a Chrome notification for a due reminder
 */
export async function createNotification(
  options: NotificationOptions
): Promise<string> {
  const { todoId, title, description, nextTrigger, priority } = options

  // Map priority to icon type for visual distinction
  const iconPath = `/icons/icon-${priority === 'high' ? '128' : '48'}.png`

  const notificationOptions: chrome.notifications.NotificationOptions = {
    type: 'basic',
    iconUrl: iconPath,
    title: title,
    message: description || formatLocalTime(nextTrigger),
    priority: priority === 'high' ? 2 : priority === 'medium' ? 1 : 0,
    buttons: [
      { title: 'Complete' },
      { title: `Snooze ${DEFAULT_SNOOZE_MINUTES}min` },
    ],
    requireInteraction: priority === 'high', // Keep high priority notifications visible
  }

  return new Promise((resolve, reject) => {
    chrome.notifications.create(todoId, notificationOptions as chrome.notifications.NotificationOptions<true>, (notificationId) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
      } else {
        resolve(notificationId)
      }
    })
  })
}

/**
 * Clear a notification
 */
export async function clearNotification(notificationId: string): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.notifications.clear(notificationId, (wasCleared) => {
      resolve(wasCleared)
    })
  })
}

// ============================================
// Task 7.4: Badge Updates
// ============================================

/**
 * Update the extension badge with due/overdue count
 */
export async function updateBadge(count: number): Promise<void> {
  const text = count > 0 ? count.toString() : ''
  const backgroundColor = count > 0 ? '#EF4444' : '#6B7280' // Red for due, gray otherwise

  await chrome.action.setBadgeText({ text })
  await chrome.action.setBadgeBackgroundColor({ color: backgroundColor })
}

/**
 * Clear the badge
 */
export async function clearBadge(): Promise<void> {
  await chrome.action.setBadgeText({ text: '' })
}

// ============================================
// Task 7.5: Sound Playback
// ============================================

/**
 * Play notification sound (loops for 30 seconds or until stopped)
 * Note: Service Workers cannot play audio directly.
 * We create an offscreen document that automatically plays the sound when created.
 */
export async function playNotificationSound(): Promise<void> {
  try {
    // Check if we can use offscreen document (Chrome 109+)
    if ('offscreen' in chrome) {
      console.log('[Notification] Preparing to play notification sound...')
      
      // Close existing offscreen document if any (to trigger fresh audio play)
      try {
        const contexts = await chrome.runtime.getContexts({
          contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
        })
        if (contexts.length > 0) {
          console.log('[Notification] Closing existing offscreen document...')
          await chrome.offscreen.closeDocument()
        }
      } catch (e) {
        // Ignore errors when closing
      }
      
      // Create a new offscreen document for audio playback
      console.log('[Notification] Creating offscreen document to play sound...')
      await chrome.offscreen.createDocument({
        url: 'src/offscreen/index.html',
        reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
        justification: 'Playing notification sound',
      })
      console.log('[Notification] Offscreen document created, sending playSound message...')
      
      // Send message to offscreen document to play sound
      await chrome.runtime.sendMessage({ action: 'playSound' })
      console.log('[Notification] playSound message sent')
      
    } else {
      console.log('[Notification] Sound playback not available in this context')
    }
  } catch (error) {
    console.error('[Notification] Failed to play sound:', error)
  }
}

/**
 * Stop the currently playing notification sound
 */
export async function stopNotificationSound(): Promise<void> {
  try {
    if ('offscreen' in chrome) {
      console.log('[Notification] Stopping notification sound...')
      
      // Check if offscreen document exists
      const contexts = await chrome.runtime.getContexts({
        contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
      })
      
      if (contexts.length > 0) {
        // Send stop message to offscreen document
        await chrome.runtime.sendMessage({ action: 'stopSound' })
        console.log('[Notification] stopSound message sent')
      }
    }
  } catch (error) {
    console.error('[Notification] Failed to stop sound:', error)
  }
}

// ============================================
// Task 7.6: Permission Request
// ============================================

/**
 * Check if notification permission is granted
 */
export async function checkNotificationPermission(): Promise<boolean> {
  return Notification.permission === 'granted'
}

/**
 * Request notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Notification.permission === 'granted') {
    return true
  }

  if (Notification.permission === 'denied') {
    return false
  }

  const result = await Notification.requestPermission()
  return result === 'granted'
}

// ============================================
// Notification Handler Types (for background service worker)
// ============================================

export interface NotificationAction {
  type: 'complete' | 'snooze' | 'click'
  todoId: string
  snoozeMinutes?: number
}

/**
 * Parse notification action from button click
 */
export function parseNotificationButtonAction(
  notificationId: string,
  buttonIndex: number
): NotificationAction {
  return {
    type: buttonIndex === NOTIFICATION_BUTTONS.COMPLETE ? 'complete' : 'snooze',
    todoId: notificationId,
    snoozeMinutes: buttonIndex === NOTIFICATION_BUTTONS.SNOOZE ? DEFAULT_SNOOZE_MINUTES : undefined,
  }
}

/**
 * Parse notification action from body click
 */
export function parseNotificationClickAction(notificationId: string): NotificationAction {
  return {
    type: 'click',
    todoId: notificationId,
  }
}
