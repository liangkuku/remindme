/**
 * Reminder System Utils
 * Handles nextTrigger calculation for fixed, relative, and recurring reminders
 */

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

// Extend dayjs with plugins
dayjs.extend(utc)
dayjs.extend(timezone)

import type {
  Reminder,
  FixedReminder,
  RelativeReminder,
  RecurringReminder,
} from '@/types'

// ============================================
// Task 5.5: Timezone Handling Utilities
// ============================================

/**
 * Get the user's current timezone
 */
export function getUserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

/**
 * Convert a local timestamp to UTC
 */
export function localToUtc(localTimestamp: number): number {
  return dayjs(localTimestamp).utc().valueOf()
}

/**
 * Convert UTC timestamp to local
 */
export function utcToLocal(utcTimestamp: number): number {
  return dayjs.utc(utcTimestamp).local().valueOf()
}

/**
 * Format timestamp for display in local timezone
 */
export function formatLocalTime(
  timestamp: number,
  format = 'YYYY-MM-DD HH:mm'
): string {
  return dayjs(timestamp).format(format)
}

/**
 * Format timestamp in user-friendly relative format
 */
export function formatRelativeTime(timestamp: number): string {
  const now = dayjs()
  const target = dayjs(timestamp)
  const diffMinutes = target.diff(now, 'minute')
  const diffHours = target.diff(now, 'hour')
  const diffDays = target.diff(now, 'day')

  if (diffMinutes < 1) {
    return 'now'
  } else if (diffMinutes < 60) {
    return `${diffMinutes}m`
  } else if (diffHours < 24) {
    return `${diffHours}h`
  } else {
    return `${diffDays}d`
  }
}

// ============================================
// Task 5.1: Fixed Time nextTrigger Calculation
// ============================================

/**
 * Calculate nextTrigger for fixed time reminder
 * @param targetTime - The target timestamp in UTC milliseconds
 * @returns The nextTrigger timestamp (same as targetTime for fixed reminders)
 */
export function calculateFixedNextTrigger(targetTime: number): number {
  return targetTime
}

/**
 * Validate that fixed time is in the future
 */
export function validateFixedTime(targetTime: number): {
  valid: boolean
  error?: string
} {
  if (targetTime <= Date.now()) {
    return { valid: false, error: 'Please select a future time' }
  }
  return { valid: true }
}

/**
 * Create a fixed reminder
 */
export function createFixedReminder(targetTime: number): FixedReminder {
  return {
    type: 'fixed',
    time: targetTime,
    nextTrigger: calculateFixedNextTrigger(targetTime),
  }
}

// ============================================
// Task 5.2: Relative Time nextTrigger Calculation
// ============================================

/** Preset relative time options in milliseconds */
export const RELATIVE_TIME_PRESETS = {
  '5min': 5 * 60 * 1000,
  '15min': 15 * 60 * 1000,
  '30min': 30 * 60 * 1000,
  '1hour': 60 * 60 * 1000,
  '2hours': 2 * 60 * 60 * 1000,
  tomorrow: 24 * 60 * 60 * 1000, // Will be adjusted for same time
} as const

export type RelativeTimePreset = keyof typeof RELATIVE_TIME_PRESETS

/**
 * Calculate nextTrigger for relative time reminder
 * @param delay - Delay in milliseconds from now
 * @param fromTime - Base time (defaults to now)
 * @returns The nextTrigger timestamp
 */
export function calculateRelativeNextTrigger(
  delay: number,
  fromTime: number = Date.now()
): number {
  return fromTime + delay
}

/**
 * Create a relative reminder
 */
export function createRelativeReminder(delay: number): RelativeReminder {
  return {
    type: 'relative',
    delay,
    nextTrigger: calculateRelativeNextTrigger(delay),
  }
}

// ============================================
// Task 5.3: Cron Expression Parser
// ============================================

/**
 * Parsed cron expression components
 * Simplified format: minute hour dayOfMonth month dayOfWeek
 * Example: "0 9 * * *" = every day at 9:00
 */
export interface ParsedCron {
  minute: number
  hour: number
  dayOfMonth: number | '*'
  month: number | '*'
  dayOfWeek: number | '*' // 0 = Sunday, 1 = Monday, etc.
}

/**
 * Parse a simplified cron expression
 * Supported formats:
 * - "0 9 * * *" - every day at 9:00
 * - "0 9 * * 1" - every Monday at 9:00
 * - "0 9 15 * *" - every 15th at 9:00
 */
export function parseCronExpression(cron: string): ParsedCron | null {
  const parts = cron.trim().split(/\s+/)

  if (parts.length !== 5) {
    return null
  }

  const [minuteStr, hourStr, dayOfMonthStr, monthStr, dayOfWeekStr] = parts

  const minute = parseInt(minuteStr, 10)
  const hour = parseInt(hourStr, 10)

  if (isNaN(minute) || minute < 0 || minute > 59) {
    return null
  }

  if (isNaN(hour) || hour < 0 || hour > 23) {
    return null
  }

  const dayOfMonth =
    dayOfMonthStr === '*' ? '*' : parseInt(dayOfMonthStr, 10)
  const month = monthStr === '*' ? '*' : parseInt(monthStr, 10)
  const dayOfWeek =
    dayOfWeekStr === '*' ? '*' : parseInt(dayOfWeekStr, 10)

  // Validate dayOfMonth
  if (dayOfMonth !== '*' && (isNaN(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31)) {
    return null
  }

  // Validate month
  if (month !== '*' && (isNaN(month) || month < 1 || month > 12)) {
    return null
  }

  // Validate dayOfWeek
  if (dayOfWeek !== '*' && (isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)) {
    return null
  }

  return { minute, hour, dayOfMonth, month, dayOfWeek }
}

/**
 * Generate cron expression from common patterns
 */
export function generateCronExpression(
  pattern: 'daily' | 'weekly' | 'monthly',
  hour: number,
  minute: number,
  dayOfWeekOrMonth?: number
): string {
  switch (pattern) {
    case 'daily':
      return `${minute} ${hour} * * *`
    case 'weekly':
      // dayOfWeekOrMonth: 0=Sunday, 1=Monday, ..., 6=Saturday
      return `${minute} ${hour} * * ${dayOfWeekOrMonth ?? 1}`
    case 'monthly':
      // dayOfWeekOrMonth: day of month (1-31)
      return `${minute} ${hour} ${dayOfWeekOrMonth ?? 1} * *`
    default:
      return `${minute} ${hour} * * *`
  }
}

// ============================================
// Task 5.4: Recurring nextTrigger Calculation
// ============================================

/**
 * Calculate next trigger time for a recurring reminder based on cron expression
 * Respects user's local timezone for scheduling
 */
export function calculateRecurringNextTrigger(
  cron: string,
  fromTime: number = Date.now()
): number {
  const parsed = parseCronExpression(cron)

  if (!parsed) {
    // Invalid cron, return tomorrow same time as fallback
    return dayjs(fromTime).add(1, 'day').valueOf()
  }

  const { minute, hour, dayOfMonth, dayOfWeek } = parsed

  // Start from the next minute to ensure we get a future time
  let candidate = dayjs(fromTime).second(0).millisecond(0)

  // Set the target time
  candidate = candidate.minute(minute).hour(hour)

  // If the time is in the past today, start from tomorrow
  if (candidate.valueOf() <= fromTime) {
    candidate = candidate.add(1, 'day')
  }

  // Handle different cron patterns
  if (dayOfMonth !== '*') {
    // Monthly pattern: find next occurrence of this day
    candidate = findNextDayOfMonth(candidate, dayOfMonth, minute, hour)
  } else if (dayOfWeek !== '*') {
    // Weekly pattern: find next occurrence of this weekday
    candidate = findNextDayOfWeek(candidate, dayOfWeek, minute, hour)
  }
  // Daily pattern: candidate is already set correctly

  return candidate.valueOf()
}

/**
 * Find the next occurrence of a specific day of month
 */
function findNextDayOfMonth(
  start: dayjs.Dayjs,
  targetDay: number,
  minute: number,
  hour: number
): dayjs.Dayjs {
  let candidate = start.date(targetDay).minute(minute).hour(hour)

  // If this month's occurrence is in the past, move to next month
  if (candidate.valueOf() <= Date.now()) {
    candidate = candidate.add(1, 'month')
  }

  // Handle months with fewer days
  const daysInMonth = candidate.daysInMonth()
  if (targetDay > daysInMonth) {
    // Use last day of month
    candidate = candidate.date(daysInMonth)
  }

  return candidate
}

/**
 * Find the next occurrence of a specific day of week
 */
function findNextDayOfWeek(
  start: dayjs.Dayjs,
  targetDay: number,
  minute: number,
  hour: number
): dayjs.Dayjs {
  const currentDay = start.day()
  let daysToAdd = targetDay - currentDay

  if (daysToAdd < 0) {
    daysToAdd += 7
  } else if (daysToAdd === 0) {
    // Same day, check if time has passed
    const todayTarget = start.minute(minute).hour(hour)
    if (todayTarget.valueOf() <= Date.now()) {
      daysToAdd = 7
    }
  }

  return start.add(daysToAdd, 'day').minute(minute).hour(hour)
}

/**
 * Calculate the next trigger after a notification for recurring reminder
 * This is called after a recurring reminder has fired to schedule the next one
 */
export function calculateNextRecurringTrigger(
  cron: string,
  lastTriggered: number = Date.now()
): number {
  // Add a small buffer (1 minute) to ensure we don't get the same trigger time
  const bufferMs = 60 * 1000
  return calculateRecurringNextTrigger(cron, lastTriggered + bufferMs)
}

/**
 * Create a recurring reminder
 */
export function createRecurringReminder(cron: string): RecurringReminder {
  return {
    type: 'recurring',
    cron,
    nextTrigger: calculateRecurringNextTrigger(cron),
  }
}

// ============================================
// Unified Reminder Helpers
// ============================================

/**
 * Calculate/recalculate nextTrigger for any reminder type
 */
export function recalculateNextTrigger(reminder: Reminder): number {
  switch (reminder.type) {
    case 'fixed':
      return reminder.time
    case 'relative':
      // For relative, recalculate from now (used when editing)
      return calculateRelativeNextTrigger(reminder.delay)
    case 'recurring':
      return calculateRecurringNextTrigger(reminder.cron)
  }
}

/**
 * Check if a reminder is due (should trigger notification)
 */
export function isReminderDue(reminder: Reminder): boolean {
  return reminder.nextTrigger <= Date.now()
}

/**
 * Check if a reminder should be marked as past (non-recurring and triggered)
 */
export function shouldMarkAsPast(reminder: Reminder, notifiedAt?: number): boolean {
  if (reminder.type === 'recurring') {
    return false // Recurring reminders never become past
  }
  return notifiedAt !== undefined || reminder.nextTrigger <= Date.now()
}

/**
 * Update reminder after notification
 * - For fixed/relative: no change (will be marked as past)
 * - For recurring: calculate next trigger
 */
export function updateReminderAfterNotification(reminder: Reminder): Reminder {
  if (reminder.type === 'recurring') {
    return {
      ...reminder,
      nextTrigger: calculateNextRecurringTrigger(reminder.cron),
    }
  }
  return reminder
}

/**
 * Snooze a reminder by a specific duration
 */
export function snoozeReminder(reminder: Reminder, snoozeMinutes: number): Reminder {
  const snoozeMs = snoozeMinutes * 60 * 1000
  return {
    ...reminder,
    nextTrigger: Date.now() + snoozeMs,
  }
}

/**
 * Get human-readable description of reminder
 */
export function getReminderDescription(reminder: Reminder): string {
  switch (reminder.type) {
    case 'fixed':
      return formatLocalTime(reminder.time)
    case 'relative':
      return formatRelativeTime(reminder.nextTrigger)
    case 'recurring':
      return describeCronPattern(reminder.cron)
  }
}

/**
 * Get human-readable description of cron pattern
 */
export function describeCronPattern(cron: string): string {
  const parsed = parseCronExpression(cron)
  if (!parsed) return cron

  const { hour, minute, dayOfMonth, dayOfWeek } = parsed
  const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`

  if (dayOfMonth !== '*') {
    return `Every ${dayOfMonth}${getOrdinalSuffix(dayOfMonth)} at ${timeStr}`
  }

  if (dayOfWeek !== '*') {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return `Every ${days[dayOfWeek]} at ${timeStr}`
  }

  return `Every day at ${timeStr}`
}

/**
 * Get ordinal suffix for a number
 */
function getOrdinalSuffix(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}
