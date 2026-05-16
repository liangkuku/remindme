/**
 * Offscreen Document Manager
 * Handles offscreen document creation and timer scheduling
 */

import { OFFSCREEN_DOCUMENT_PATH, TODO_ALARM_PREFIX } from './constants'

// State for tracking offscreen document creation
let offscreenDocumentCreating: Promise<void> | null = null

/**
 * Check if offscreen document exists
 */
export async function hasOffscreenDocument(): Promise<boolean> {
  const runtime = chrome.runtime as typeof chrome.runtime & {
    getContexts?: (filter: { contextTypes: string[]; documentUrls: string[] }) => Promise<{ length: number }[]>
  }
  
  if (runtime.getContexts) {
    const contexts = await runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH)],
    })
    return contexts.length > 0
  }
  
  // Fallback for older Chrome versions - try to create and catch error
  return false
}

/**
 * Ensure offscreen document is created
 */
export async function ensureOffscreenDocument(): Promise<void> {
  if (await hasOffscreenDocument()) {
    return
  }
  
  // Prevent concurrent creation attempts
  if (offscreenDocumentCreating) {
    await offscreenDocumentCreating
    return
  }
  
  offscreenDocumentCreating = chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK, chrome.offscreen.Reason.BLOBS],
    justification: 'Play notification sounds and schedule precise timers',
  })
  
  try {
    await offscreenDocumentCreating
    console.log('[Background] Offscreen document created')
  } catch (error) {
    // Document might already exist
    if (!(error instanceof Error && error.message.includes('already exists'))) {
      console.error('[Background] Failed to create offscreen document:', error)
    }
  } finally {
    offscreenDocumentCreating = null
  }
}

/**
 * Schedule a precise timer using offscreen document
 */
export async function scheduleOffscreenTimer(todoId: string, delay: number): Promise<void> {
  await ensureOffscreenDocument()
  
  console.log('[Background] Scheduling offscreen timer:', {
    todoId,
    delay,
    delaySeconds: Math.round(delay / 1000),
  })
  
  try {
    await chrome.runtime.sendMessage({
      action: 'scheduleTimer',
      todoId,
      delay,
    })
  } catch (error) {
    console.error('[Background] Failed to schedule offscreen timer:', error)
    // Fallback to chrome.alarms if offscreen fails
    await createChromeAlarmFallback(todoId, delay)
  }
}

/**
 * Cancel an offscreen timer
 */
export async function cancelOffscreenTimer(todoId: string): Promise<void> {
  if (!(await hasOffscreenDocument())) {
    return
  }
  
  try {
    await chrome.runtime.sendMessage({
      action: 'cancelTimer',
      todoId,
    })
  } catch (error) {
    // Offscreen document might have been closed
    console.log('[Background] Could not cancel offscreen timer:', error)
  }
}

/**
 * Create a chrome.alarms alarm as fallback (for long delays or when offscreen fails)
 */
async function createChromeAlarmFallback(todoId: string, delay: number): Promise<void> {
  const alarmName = `${TODO_ALARM_PREFIX}${todoId}`
  const triggerTime = Date.now() + delay
  
  await chrome.alarms.clear(alarmName)
  chrome.alarms.create(alarmName, {
    when: triggerTime,
  })
  
  console.log('[Background] Chrome alarm created (fallback):', {
    alarmName,
    triggerTime: new Date(triggerTime).toISOString(),
  })
}
