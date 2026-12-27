import { MarkAttribution, type MarkAuthor } from './MarkAttribution'
import tokens from '../../../docs/handoff/design-tokens.json'

export type ClinicianMark = { id: string; outcome: string; at: string; author: MarkAuthor }

export function ClinicianMarkList({ marks, timeZone }: { marks: ClinicianMark[]; timeZone: string }) {
  const time = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone })
  if (!marks.length) return <p>No marks in this period.</p>
  return <ul style={{ display: 'grid', gap: tokens.space.rowGap }}>
    {marks.map(mark => <li key={mark.id}>
      <p>{mark.outcome} · <time dateTime={mark.at}>{time.format(new Date(mark.at))}</time></p>
      <MarkAttribution author={mark.author} />
    </li>)}
  </ul>
}
