/**
 * TagInput Component
 * Task 9.5: Create TagInput component with autocomplete
 */

import { useState, useRef, useEffect } from 'react'
import { X, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTodoStore } from '@/store/todoStore'

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  maxTags?: number
}

export function TagInput({ value, onChange, maxTags = 5 }: TagInputProps) {
  const { t } = useTranslation()
  const [input, setInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Get all unique tags from existing todos for autocomplete
  const todos = useTodoStore((s) => s.todos)
  const existingTags = Array.from(new Set(todos.flatMap((todo) => todo.tags)))

  // Filter suggestions based on input
  const suggestions = existingTags.filter(
    (tag) =>
      tag.toLowerCase().includes(input.toLowerCase()) &&
      !value.includes(tag) &&
      input.length > 0
  )

  // Handle click outside to close suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim()
    if (trimmedTag && !value.includes(trimmedTag) && value.length < maxTags) {
      onChange([...value, trimmedTag])
      setInput('')
      setShowSuggestions(false)
    }
  }

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter((tag) => tag !== tagToRemove))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault()
      addTag(input)
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      removeTag(value[value.length - 1])
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      {/* Tags display */}
      <div
        className="
          flex flex-wrap gap-1.5 p-2
          border border-gray-200 dark:border-gray-700 rounded-lg
          bg-white dark:bg-gray-800
          focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500
          transition-all
        "
      >
        {/* Existing tags */}
        {value.map((tag) => (
          <span
            key={tag}
            className="
              inline-flex items-center gap-1 px-2 py-0.5 rounded
              bg-primary-100 dark:bg-primary-900/50 
              text-primary-700 dark:text-primary-300
              text-sm
            "
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="hover:text-primary-900 dark:hover:text-primary-100"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}

        {/* Input field */}
        {value.length < maxTags && (
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setShowSuggestions(true)
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            placeholder={value.length === 0 ? t('todo.tags.placeholder') : ''}
            className="
              flex-1 min-w-[80px] bg-transparent border-0 
              text-sm text-gray-900 dark:text-gray-100
              placeholder:text-gray-400
              focus:outline-none focus:ring-0
            "
          />
        )}

        {/* Add button */}
        {input.trim() && value.length < maxTags && (
          <button
            type="button"
            onClick={() => addTag(input)}
            className="
              inline-flex items-center gap-1 px-2 py-0.5 rounded
              bg-gray-100 dark:bg-gray-700 
              text-gray-600 dark:text-gray-300
              text-sm hover:bg-gray-200 dark:hover:bg-gray-600
            "
          >
            <Plus className="w-3 h-3" />
            {t('todo.tags.add')}
          </button>
        )}
      </div>

      {/* Autocomplete suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          className="
            absolute z-10 w-full mt-1 py-1
            bg-white dark:bg-gray-800
            border border-gray-200 dark:border-gray-700
            rounded-lg shadow-lg
            max-h-32 overflow-y-auto
          "
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTag(suggestion)}
              className="
                w-full px-3 py-1.5 text-left text-sm
                text-gray-700 dark:text-gray-300
                hover:bg-gray-100 dark:hover:bg-gray-700
              "
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Tag limit hint */}
      {value.length >= maxTags && (
        <p className="mt-1 text-xs text-gray-400">
          Maximum {maxTags} tags
        </p>
      )}
    </div>
  )
}

export default TagInput
