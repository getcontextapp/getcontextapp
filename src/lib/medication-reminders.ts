import type { SupabaseClient } from '@supabase/supabase-js'

export async function answeredDoseIds(db: SupabaseClient, items: { id: string; category?: string; assigned_to?: string | null }[]) {
  const ids = items.filter(item => item.category === 'medication').map(item => item.id)
  if (!ids.length) return new Set<string>()
  const { data, error } = await db.from('medication_answers').select('activity_id').in('activity_id', ids)
  // If the answer store is unavailable, do not send a potentially duplicate dose prompt.
  return new Set(error ? ids : [
    ...(data ?? []).map(row => row.activity_id),
    ...items.filter(item => item.category === 'medication' && !item.assigned_to).map(item => item.id),
  ])
}
