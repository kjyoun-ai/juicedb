import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function calculateWilsonScore(positive: number, total: number, confidence = 0.95): number {
  if (total === 0) return 0
  
  const z = confidence === 0.95 ? 1.96 : 1.645 // 95% or 90% confidence
  const phat = positive / total
  const n = total
  
  const numerator = phat + (z * z) / (2 * n) - z * Math.sqrt((phat * (1 - phat) + (z * z) / (4 * n)) / n)
  const denominator = 1 + (z * z) / n
  
  return Math.max(0, Math.min(1, numerator / denominator))
}

export function formatRating(rating: number): string {
  return rating.toFixed(1)
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
