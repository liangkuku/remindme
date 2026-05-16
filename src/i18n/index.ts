/**
 * i18n configuration with react-i18next
 */

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import zhCN from './locales/zh-CN.json'
import enUS from './locales/en-US.json'
import type { Language } from '@/types'

// Language resources
const resources = {
  'zh-CN': { translation: zhCN },
  'en-US': { translation: enUS },
}

// Detect user's preferred language
function detectLanguage(): Language {
  // Check if we have a saved preference (will be loaded from settings later)
  const savedLang = localStorage.getItem('remindme-language')
  if (savedLang && (savedLang === 'zh-CN' || savedLang === 'en-US')) {
    return savedLang
  }

  // Detect from browser
  const browserLang = navigator.language
  if (browserLang.startsWith('zh')) {
    return 'zh-CN'
  }
  return 'en-US'
}

// Initialize i18n
i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: 'en-US',
  interpolation: {
    escapeValue: false, // React already escapes
  },
  react: {
    useSuspense: false, // Disable suspense for Chrome extension
  },
})

/**
 * Change the current language
 */
export function changeLanguage(language: Language): void {
  i18n.changeLanguage(language)
  localStorage.setItem('remindme-language', language)
}

/**
 * Get the current language
 */
export function getCurrentLanguage(): Language {
  return i18n.language as Language
}

/**
 * Get supported languages
 */
export function getSupportedLanguages(): Language[] {
  return ['zh-CN', 'en-US']
}

export default i18n
