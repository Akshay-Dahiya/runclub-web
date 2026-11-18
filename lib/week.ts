/**
 * Shared helper for Monday-to-Sunday calendar weeks.
 * Ensures identical calculation across dashboard, leaderboard, feed, reviews, and API routes.
 */

export interface WeekRange {
  start: Date
  end: Date
  label: string // e.g. "Mon 16 Nov – Sun 22 Nov"
}

export function getWeekRange(dateInput: Date | string | number = new Date()): WeekRange {
  const d = new Date(dateInput)
  const day = d.getDay() // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMon = (day + 6) % 7 // Mon = 0 ... Sun = 6

  const start = new Date(d)
  start.setDate(d.getDate() - diffToMon)
  start.setHours(0, 0, 0, 0)

  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)

  const fmt = (dt: Date) =>
    dt.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })

  return {
    start,
    end,
    label: `${fmt(start)} – ${fmt(end)}`,
  }
}
