import type { ReactNode } from 'react'
import './site.css'

export function SiteDocument({ name, children }: { name: string; children: ReactNode }) {
  return <div data-context-site={name}>{children}</div>
}
