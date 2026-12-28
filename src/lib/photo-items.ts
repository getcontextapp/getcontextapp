export type PhotoItem = {
  title: string
  date: string | null
  time: string | null
  kind: 'appointment' | 'task' | 'medicine' | 'note'
  confidence: number | null
}

export function readPhotoItems(value: unknown): PhotoItem[] {
  if (!Array.isArray(value)) return []
  return value.filter(item => item && typeof item.title === 'string' && item.title.trim()).slice(0, 12).map(item => {
    const date = typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
      ? new Date(`${item.date}T00:00:00Z`) : null
    return {
      title: item.title.trim().slice(0, 160),
      date: date && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === item.date ? item.date : null,
      time: typeof item.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time) ? item.time : null,
      kind: item.kind === 'appointment' || item.kind === 'medicine' || item.kind === 'note' ? item.kind : 'task',
      confidence: typeof item.confidence === 'number' && Number.isFinite(item.confidence) && item.confidence >= 0 && item.confidence <= 1
        ? item.confidence : null,
    }
  })
}
