/**
 * Smart parsing and formatting for user-entered running Pace and Duration.
 * Tolerates missing colons, typos, and delimiters like `;`, `-`, `.`, `/`, spaces.
 */

/**
 * Parses user pace input into total seconds per kilometer.
 * Handles:
 * - "5:30", "5.30", "5;30", "5-30", "5 30", "5/30" -> 330 sec (5:30/km)
 * - "530" -> 330 sec (5:30/km)
 * - "605" -> 365 sec (6:05/km)
 * - "5" -> 300 sec (5:00/km)
 * - "5 min/km" -> 300 sec
 */
export function parsePaceToSec(input: string | null | undefined): number {
  if (!input) return 0
  let clean = input.trim().toLowerCase().replace(/min\/km|km|min/g, '').trim()
  if (!clean) return 0

  // Normalize delimiters: replace ;, -, ., _, space, /, \ with :
  clean = clean.replace(/[;\-\._\/\s\\]+/g, ':')

  // If user entered only digits without any delimiter:
  if (/^\d+$/.test(clean)) {
    if (clean.length <= 2) {
      return parseInt(clean, 10) * 60 // e.g. "5" -> 5:00/km, "6" -> 6:00/km
    } else if (clean.length === 3) {
      const min = parseInt(clean[0], 10)
      const sec = parseInt(clean.slice(1), 10)
      if (sec < 60) return min * 60 + sec // e.g. "530" -> 5:30, "605" -> 6:05
    } else if (clean.length === 4) {
      const min = parseInt(clean.slice(0, 2), 10)
      const sec = parseInt(clean.slice(2), 10)
      if (sec < 60) return min * 60 + sec // e.g. "0530" -> 5:30, "1030" -> 10:30
    }
  }

  if (clean.includes(':')) {
    const parts = clean.split(':').map((p) => parseInt(p, 10) || 0)
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) return parts[0] * 60 + parts[1]
  }

  const num = parseFloat(clean)
  return Number.isFinite(num) ? Math.round(num * 60) : 0
}

/**
 * Parses user duration input into total seconds.
 * Handles:
 * - "45", "45 mins", "45m" -> 2700 sec
 * - "45:00", "45.00", "45;00", "45-00" -> 2700 sec
 * - "1:15", "1.15", "1;15", "1-15", "115", "1 hr 15 min" -> 4500 sec
 */
export function parseDurationToSec(input: string | null | undefined, distanceKm = 0): number {
  if (!input) return 0
  let clean = input.trim().toLowerCase().replace(/hrs?|hours?|mins?|minutes?|secs?|seconds?|h|m|s/g, ' ').trim()
  if (!clean) return 0

  clean = clean.replace(/[;\-\._\/\s\\]+/g, ':')

  // Plain digits without delimiter
  if (/^\d+$/.test(clean)) {
    const num = parseInt(clean, 10)
    if (clean.length === 3) {
      const h = parseInt(clean[0], 10)
      const m = parseInt(clean.slice(1), 10)
      if (m < 60) return h * 3600 + m * 60 // e.g. "115" -> 1 hr 15 min
    } else if (clean.length === 4) {
      const h = parseInt(clean.slice(0, 2), 10)
      const m = parseInt(clean.slice(2), 10)
      if (h < 24 && m < 60) return h * 3600 + m * 60 // e.g. "0115" -> 1 hr 15 min
    }
    return num * 60 // e.g. "45" -> 45 minutes
  }

  if (clean.includes(':')) {
    const parts = clean.split(':').map((p) => parseInt(p, 10) || 0)
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
    if (parts.length === 2) {
      const optionA = parts[0] * 3600 + parts[1] * 60 // HH:MM
      const optionB = parts[0] * 60 + parts[1] // MM:SS
      const paceA = distanceKm > 0 ? optionA / distanceKm : 0
      const paceB = distanceKm > 0 ? optionB / distanceKm : 0
      const realisticA = paceA >= 150 && paceA <= 900
      const realisticB = paceB >= 150 && paceB <= 900
      if (realisticA && !realisticB) return optionA
      if (realisticB && !realisticA) return optionB
      if (parts[0] >= 3) return optionB // e.g. 25:00 is 25 mins
      return optionA // e.g. 1:15 is 1 hr 15 min
    }
  }

  const num = parseFloat(clean)
  return Number.isFinite(num) ? Math.round(num * 60) : 0
}

/**
 * Formats seconds into MM:SS string
 */
export function formatPace(sec: number): string {
  if (!sec || !Number.isFinite(sec)) return ''
  const m = Math.floor(sec / 60)
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

/**
 * Formats seconds into HH:MM or MM:SS duration string
 */
export function formatDuration(sec: number): string {
  if (!sec || !Number.isFinite(sec)) return ''
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = String(sec % 60).padStart(2, '0')
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${s}`
  }
  return `${m}:${s}`
}
