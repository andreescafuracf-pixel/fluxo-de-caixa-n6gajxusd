/* General utility functions (exposes cn and date helpers) */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges multiple class names into a single string
 * @param inputs - Array of class names
 * @returns Merged class names
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats a local Date object to YYYY-MM-DD string without UTC shift.
 */
export function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dt = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dt}`
}

/**
 * Returns today's date formatted as YYYY-MM-DD in the user's local timezone.
 */
export function getTodayDateStr(): string {
  return formatLocalDate(new Date())
}

/**
 * Extracts YYYY-MM-DD from any date string or PocketBase ISO date field.
 * Avoids any timezone shift or parsing issue.
 */
export function getTxDate(dateVal?: string): string {
  if (!dateVal) return ''
  const match = dateVal.match(/^(\d{4}-\d{2}-\d{2})/)
  if (match) return match[1]
  return dateVal.split('T')[0] || ''
}
