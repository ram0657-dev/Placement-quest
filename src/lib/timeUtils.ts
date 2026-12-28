// Consistent daily reset utilities anchored to 5:00 AM IST (UTC+05:30)
// Independent of the student's browser/OS timezone.

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000
const RESET_HOUR_IST = 5

/**
 * Returns the epoch ms of the most recent 5:00 AM IST reset boundary <= now.
 */
export function getLast5AMIST(now = Date.now()): number {
  const istNow = new Date(now + IST_OFFSET_MS)
  const y = istNow.getUTCFullYear()
  const m = istNow.getUTCMonth()
  const d = istNow.getUTCDate()

  let resetIstMs = Date.UTC(y, m, d, RESET_HOUR_IST, 0, 0, 0)
  if (istNow.getTime() < resetIstMs) {
    resetIstMs -= 24 * 60 * 60 * 1000
  }
  return resetIstMs - IST_OFFSET_MS
}

/**
 * Returns milliseconds remaining until the next 5:00 AM IST reset boundary.
 */
export function msUntilNext5AMIST(now = Date.now()): number {
  const last = getLast5AMIST(now)
  const next = last + 24 * 60 * 60 * 1000
  return Math.max(0, next - now)
}

/**
 * Returns the active cycle day key (YYYY-MM-DD in IST) for the current 5:00 AM IST window.
 * Example: 2026-12-29 03:30 AM IST -> "2026-12-28"
 *          2026-12-29 05:00 AM IST -> "2026-12-29"
 */
export function getISTDayKey(now = Date.now()): string {
  const lastResetUtcMs = getLast5AMIST(now)
  const istReset = new Date(lastResetUtcMs + IST_OFFSET_MS)
  const y = istReset.getUTCFullYear()
  const m = String(istReset.getUTCMonth() + 1).padStart(2, '0')
  const d = String(istReset.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Returns calendar YYYY-MM-DD in IST (for activity heatmap / streak tracking).
 */
export function getISTCalendarKey(now = Date.now()): string {
  const ist = new Date(now + IST_OFFSET_MS)
  const y = ist.getUTCFullYear()
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0')
  const d = String(ist.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatUnlockTime(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}
