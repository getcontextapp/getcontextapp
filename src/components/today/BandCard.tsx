'use client'

import type { ReactNode } from 'react'
import type { BandTone } from './Band'

export function BandCard({ id, children }: { tone: BandTone; id?: string; children: ReactNode }) {
  return <div id={id} className="context-day-row">{children}</div>
}
