/**
 * Context Menu Manager
 * Handles right-click context menu for quick add
 */

import { CONTEXT_MENU_ID, MAX_TITLE_LENGTH } from './constants'

/**
 * Register context menu item
 */
export async function registerContextMenu(): Promise<void> {
  // Remove existing menu items first
  await chrome.contextMenus.removeAll()

  // Create new menu item for text selection
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: 'Add to RemindMe',
    contexts: ['selection'],
  })

  console.log('[Background] Context menu registered')
}

/**
 * Handle context menu click
 */
export async function handleContextMenuClick(
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab
): Promise<void> {
  if (info.menuItemId !== CONTEXT_MENU_ID) {
    return
  }

  const selectedText = info.selectionText?.trim()

  if (!selectedText) {
    return
  }

  // Truncate if too long
  const title =
    selectedText.length > MAX_TITLE_LENGTH
      ? selectedText.substring(0, MAX_TITLE_LENGTH) + '...'
      : selectedText

  // Store the selected text for popup to retrieve
  await chrome.storage.local.set({
    pendingQuickAdd: {
      title,
      sourceUrl: tab?.url,
      timestamp: Date.now(),
    },
  })

  // Open popup (this will trigger the add form)
  // Note: chrome.action.openPopup() requires user gesture, so we open in a new tab as fallback
  try {
    await chrome.action.openPopup()
  } catch {
    // Fallback: send message to any open popup
    chrome.runtime.sendMessage({
      action: 'quickAdd',
      data: { title },
    }).catch(() => {
      // No popup listening, that's ok
    })
  }
}
