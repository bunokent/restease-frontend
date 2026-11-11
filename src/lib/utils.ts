import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Build a public storage URL for a stored image path.
 * Mirrors Storage::disk('public')->url($path) → {VITE_API_URL}/storage/<path>
 */
export function getImageUrl(path: string | null | undefined): string {
  if (!path) return ""
  const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000"
  return `${backendUrl}/storage/${path}`
}
