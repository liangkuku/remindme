/**
 * Background Service Worker Constants
 */

// Alarm configuration
export const ALARM_NAME = 'remindme-check'
export const ALARM_INTERVAL_MINUTES = 1  // Check every minute as backup

// Todo alarm prefix for individual todo alarms
export const TODO_ALARM_PREFIX = 'todo-'

// Context menu
export const CONTEXT_MENU_ID = 'add-to-remindme'
export const MAX_TITLE_LENGTH = 100

// Notification timing
/** Minimum interval between repeated notifications for the same todo (1 minute) */
export const REPEAT_NOTIFICATION_INTERVAL_MS = 60 * 1000

// Offscreen document configuration
/** Threshold for using offscreen timer vs chrome.alarms (5 minutes) */
export const OFFSCREEN_TIMER_THRESHOLD_MS = 5 * 60 * 1000
export const OFFSCREEN_DOCUMENT_PATH = '/src/offscreen/index.html'
