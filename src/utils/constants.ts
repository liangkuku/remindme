/**
 * Global Time Constants
 * Centralized time-related constants to avoid magic numbers
 */

// ============================================
// Time Units (in milliseconds)
// ============================================

export const SECONDS = {
  ONE: 1000,
  FIVE: 5 * 1000,
  TEN: 10 * 1000,
  THIRTY: 30 * 1000,
} as const

export const MINUTES = {
  ONE: 60 * 1000,
  FIVE: 5 * 60 * 1000,
  FIFTEEN: 15 * 60 * 1000,
  THIRTY: 30 * 60 * 1000,
} as const

export const HOURS = {
  ONE: 60 * 60 * 1000,
  TWO: 2 * 60 * 60 * 1000,
  TWENTY_FOUR: 24 * 60 * 60 * 1000,
} as const

// ============================================
// Relative Time Presets for TimeSelector
// ============================================

export const RELATIVE_TIME_PRESETS = [
  { label: '5min', value: MINUTES.FIVE },
  { label: '15min', value: MINUTES.FIFTEEN },
  { label: '30min', value: MINUTES.THIRTY },
  { label: '1hour', value: HOURS.ONE },
] as const

// ============================================
// Default Values
// ============================================

/** Default snooze duration in minutes */
export const DEFAULT_SNOOZE_MINUTES = 15

/** Default custom time values (0h 1m 0s) */
export const DEFAULT_CUSTOM_TIME = {
  hours: 0,
  minutes: 1,
  seconds: 0,
} as const
