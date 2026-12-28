import { Journal } from '@/components/participant/Journal'
import type { Reflection } from '@/types'

export default function DailyReflection({ initialReflection }: { initialReflection: Reflection | null }) {
  return <section id="daily-reflection" aria-label="Daily reflection">
    <Journal recap initialReflection={initialReflection} />
  </section>
}
