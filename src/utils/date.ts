/**
 * Date formatting utilities with locale support
 * Task 8.4: Implement date formatting per locale (dayjs locales)
 */

import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'
import calendar from 'dayjs/plugin/calendar'
import 'dayjs/locale/zh-cn'
import 'dayjs/locale/en'
import type { Language } from '@/types'

// Extend dayjs with plugins
dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)
dayjs.extend(calendar)

// Map our language codes to dayjs locale codes
const LOCALE_MAP: Record<Language, string> = {
  'zh-CN': 'zh-cn',
  'en-US': 'en',
}

/**
 * Set the global dayjs locale
 */
export function setDateLocale(language: Language): void {
  const locale = LOCALE_MAP[language] || 'en'
  dayjs.locale(locale)
}

/**
 * Get dayjs instance with correct locale
 */
export function getLocalizedDayjs(language?: Language): typeof dayjs {
  if (language) {
    const locale = LOCALE_MAP[language] || 'en'
    return ((...args: Parameters<typeof dayjs>) => dayjs(...args).locale(locale)) as typeof dayjs
  }
  return dayjs
}

/**
 * Format date according to locale
 * zh-CN: "2024年12月25日 09:00"
 * en-US: "Dec 25, 2024 9:00 AM"
 */
export function formatDate(
  timestamp: number,
  language: Language,
  options?: { showTime?: boolean; showYear?: boolean }
): string {
  const { showTime = true, showYear = true } = options || {}
  const locale = LOCALE_MAP[language] || 'en'
  const d = dayjs(timestamp).locale(locale)

  if (language === 'zh-CN') {
    if (showTime && showYear) {
      return d.format('YYYY年M月D日 HH:mm')
    } else if (showTime) {
      return d.format('M月D日 HH:mm')
    } else if (showYear) {
      return d.format('YYYY年M月D日')
    }
    return d.format('M月D日')
  }

  // en-US
  if (showTime && showYear) {
    return d.format('MMM D, YYYY h:mm A')
  } else if (showTime) {
    return d.format('MMM D h:mm A')
  } else if (showYear) {
    return d.format('MMM D, YYYY')
  }
  return d.format('MMM D')
}

/**
 * Format time only
 * zh-CN: "09:00"
 * en-US: "9:00 AM"
 */
export function formatTime(timestamp: number, language: Language): string {
  const locale = LOCALE_MAP[language] || 'en'
  const d = dayjs(timestamp).locale(locale)

  if (language === 'zh-CN') {
    return d.format('HH:mm')
  }
  return d.format('h:mm A')
}

/**
 * Format relative time (e.g., "in 30 minutes", "2 hours ago")
 */
export function formatRelative(timestamp: number, language: Language): string {
  const locale = LOCALE_MAP[language] || 'en'
  return dayjs(timestamp).locale(locale).fromNow()
}

/**
 * Format with calendar terms (Today, Tomorrow, Yesterday, etc.)
 */
export function formatCalendar(timestamp: number, language: Language): string {
  const locale = LOCALE_MAP[language] || 'en'
  const d = dayjs(timestamp).locale(locale)
  const now = dayjs()

  // Check if same day
  if (d.isSame(now, 'day')) {
    return language === 'zh-CN' ? '今天' : 'Today'
  }

  // Check if tomorrow
  if (d.isSame(now.add(1, 'day'), 'day')) {
    return language === 'zh-CN' ? '明天' : 'Tomorrow'
  }

  // Check if yesterday
  if (d.isSame(now.subtract(1, 'day'), 'day')) {
    return language === 'zh-CN' ? '昨天' : 'Yesterday'
  }

  // Within this week
  if (d.isSame(now, 'week')) {
    return d.format('dddd')
  }

  // Otherwise return formatted date
  return formatDate(timestamp, language, { showTime: false, showYear: d.year() !== now.year() })
}

/**
 * Format smart date - shows relative for near dates, full for far dates
 * Used for todo reminder display
 * 
 * Refactored: Decomposed into helper functions with guard clauses
 */
export function formatSmartDate(timestamp: number, language: Language): string {
  const now = dayjs()
  const d = dayjs(timestamp)
  const diffHours = d.diff(now, 'hour')

  // Guard: Very near times (within 1 hour) - use relative format
  if (Math.abs(diffHours) < 1) {
    return formatRelative(timestamp, language)
  }

  // Past times
  if (diffHours < 0) {
    return formatPastDate(timestamp, language, now, d)
  }

  // Future times
  return formatFutureDate(timestamp, language, now, d)
}

/**
 * Format past dates with appropriate granularity
 */
function formatPastDate(
  timestamp: number,
  language: Language,
  now: dayjs.Dayjs,
  d: dayjs.Dayjs
): string {
  // Same day or yesterday: show calendar term + time
  if (d.isSame(now, 'day') || d.isSame(now.subtract(1, 'day'), 'day')) {
    return `${formatCalendar(timestamp, language)} ${formatTime(timestamp, language)}`
  }
  // Older: show full date
  return formatDate(timestamp, language)
}

/**
 * Format future dates with appropriate granularity
 */
function formatFutureDate(
  timestamp: number,
  language: Language,
  now: dayjs.Dayjs,
  d: dayjs.Dayjs
): string {
  const diffDays = d.diff(now, 'day')

  // Today or tomorrow: show calendar term + time
  if (d.isSame(now, 'day') || d.isSame(now.add(1, 'day'), 'day')) {
    return `${formatCalendar(timestamp, language)} ${formatTime(timestamp, language)}`
  }
  // Within a week: show weekday + time
  if (diffDays <= 7) {
    const locale = LOCALE_MAP[language] || 'en'
    return `${d.locale(locale).format('dddd')} ${formatTime(timestamp, language)}`
  }
  // Further: show full date
  return formatDate(timestamp, language)
}

/**
 * Format duration in human readable form
 */
export function formatDuration(milliseconds: number, language: Language): string {
  const minutes = Math.floor(milliseconds / (1000 * 60))
  const hours = Math.floor(milliseconds / (1000 * 60 * 60))
  const days = Math.floor(milliseconds / (1000 * 60 * 60 * 24))

  if (language === 'zh-CN') {
    if (minutes < 60) {
      return `${minutes}分钟`
    } else if (hours < 24) {
      return `${hours}小时`
    }
    return `${days}天`
  }

  // en-US
  if (minutes < 60) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`
  } else if (hours < 24) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`
  }
  return `${days} day${days !== 1 ? 's' : ''}`
}

/**
 * Get weekday names for locale
 */
export function getWeekdayNames(language: Language, format: 'short' | 'long' = 'long'): string[] {
  const locale = LOCALE_MAP[language] || 'en'
  const baseDate = dayjs().locale(locale).startOf('week')

  return Array.from({ length: 7 }, (_, i) =>
    baseDate.add(i, 'day').format(format === 'short' ? 'dd' : 'dddd')
  )
}

/**
 * Get month names for locale
 */
export function getMonthNames(language: Language, format: 'short' | 'long' = 'long'): string[] {
  const locale = LOCALE_MAP[language] || 'en'
  const baseDate = dayjs().locale(locale).startOf('year')

  return Array.from({ length: 12 }, (_, i) =>
    baseDate.add(i, 'month').format(format === 'short' ? 'MMM' : 'MMMM')
  )
}
