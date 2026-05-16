/**
 * Offscreen document for audio playback and precise timing
 * Required because Service Workers:
 * - Cannot play audio directly
 * - Have chrome.alarms minimum delay of ~30 seconds
 */

const NOTIFICATION_SOUND_PATH = '/sounds/notification.wav'
const SOUND_DURATION_MS = 30 * 1000  // Play sound for 30 seconds

// Store active timers for cancellation
const activeTimers: Map<string, ReturnType<typeof setTimeout>> = new Map()

// Store active audio playback state
let currentAudio: HTMLAudioElement | null = null
let soundStopTimer: ReturnType<typeof setTimeout> | null = null
let isPlaying = false

console.log('[Offscreen] Script loaded')

/**
 * Stop any currently playing sound
 */
function stopSound(): void {
  console.log('[Offscreen] stopSound() called')
  
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio.loop = false
    currentAudio = null
  }
  
  if (soundStopTimer) {
    clearTimeout(soundStopTimer)
    soundStopTimer = null
  }
  
  isPlaying = false
  console.log('[Offscreen] Sound stopped')
}

/**
 * Play the notification sound for 30 seconds (looping if needed)
 */
async function playSound(): Promise<void> {
  console.log('[Offscreen] playSound() called')
  
  // Stop any existing playback first
  stopSound()
  
  const audio = new Audio(NOTIFICATION_SOUND_PATH)
  audio.volume = 0.7
  audio.loop = true  // Loop the sound
  
  currentAudio = audio
  isPlaying = true

  try {
    console.log('[Offscreen] Starting audio playback (will loop for 30s)...')
    await audio.play()
    console.log('[Offscreen] Audio playback started')
    
    // Stop after 30 seconds
    soundStopTimer = setTimeout(() => {
      console.log('[Offscreen] 30 seconds elapsed, stopping sound')
      stopSound()
    }, SOUND_DURATION_MS)
    
  } catch (error) {
    console.error('[Offscreen] audio.play() failed:', error)
    isPlaying = false
    currentAudio = null
    throw error
  }
}

/**
 * Schedule a precise timer for a todo reminder
 */
function scheduleTimer(todoId: string, delay: number): void {
  // Cancel existing timer for this todo if any
  cancelTimer(todoId)
  
  console.log('[Offscreen] Scheduling timer:', {
    todoId,
    delay,
    delaySeconds: Math.round(delay / 1000),
    fireAt: new Date(Date.now() + delay).toISOString(),
  })
  
  const timerId = setTimeout(() => {
    console.log('[Offscreen] Timer fired for todo:', todoId)
    activeTimers.delete(todoId)
    
    // Notify the background service worker
    chrome.runtime.sendMessage({
      action: 'offscreenTimerFired',
      todoId,
    }).catch((error) => {
      console.error('[Offscreen] Failed to send timer fired message:', error)
    })
  }, delay)
  
  activeTimers.set(todoId, timerId)
}

/**
 * Cancel a scheduled timer
 */
function cancelTimer(todoId: string): boolean {
  const timerId = activeTimers.get(todoId)
  if (timerId) {
    clearTimeout(timerId)
    activeTimers.delete(todoId)
    console.log('[Offscreen] Timer cancelled for todo:', todoId)
    return true
  }
  return false
}

/**
 * Get list of active timer IDs
 */
function getActiveTimers(): string[] {
  return Array.from(activeTimers.keys())
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  console.log('[Offscreen] Received message:', message)
  
  if (message.action === 'playSound') {
    playSound()
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }))
    return true // Will respond asynchronously
  }
  
  if (message.action === 'stopSound') {
    stopSound()
    sendResponse({ success: true })
    return false
  }
  
  if (message.action === 'scheduleTimer') {
    const { todoId, delay } = message
    if (typeof todoId === 'string' && typeof delay === 'number' && delay > 0) {
      scheduleTimer(todoId, delay)
      sendResponse({ success: true })
    } else {
      sendResponse({ success: false, error: 'Invalid todoId or delay' })
    }
    return false
  }
  
  if (message.action === 'cancelTimer') {
    const { todoId } = message
    const cancelled = cancelTimer(todoId)
    sendResponse({ success: true, cancelled })
    return false
  }
  
  if (message.action === 'getActiveTimers') {
    sendResponse({ success: true, timers: getActiveTimers() })
    return false
  }
  
  return false
})

// Don't auto-play on load - only play when requested
console.log('[Offscreen] Ready and listening for messages')
