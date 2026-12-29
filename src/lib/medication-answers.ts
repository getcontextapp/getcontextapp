import { localWallTime } from './notification-scheduler'

export const doseAnswers = ['taken', 'unsure', 'not_taken', 'not_needed'] as const
export type DoseAnswer = typeof doseAnswers[number]

export const doseAnswerLabels: Record<DoseAnswer, string> = {
  taken: 'Taken', unsure: 'Not sure', not_taken: 'Did not take', not_needed: 'Not needed today',
}

type DoseTiming = {
  planned_for: string
  expected_time?: string | null
  reminder_window_start?: string | null
  reminder_window_end?: string | null
}

export function doseWindow(dose: DoseTiming, timezone: string) {
  const startTime = dose.reminder_window_start ?? dose.expected_time
  if (!startTime) return null
  const start = localWallTime(dose.planned_for, startTime, timezone).getTime()
  // Exact-time doses can be answered during the first reminder and the fifteen-minute follow-up.
  const end = dose.reminder_window_end
    ? localWallTime(dose.planned_for, dose.reminder_window_end, timezone).getTime()
    : start + 30 * 60_000
  return end > start ? { start, end } : null
}
