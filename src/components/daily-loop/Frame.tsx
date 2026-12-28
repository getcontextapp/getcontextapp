'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

import { stack } from './frame-style'
export { stack, inset, detailRow, field, writtenClock, writtenDate } from './frame-style'

const { color, space, type } = tokens
export function Frame({ title, back, eyebrow, headerAction, children }: { title: string; back: string; eyebrow?: ReactNode; headerAction?: ReactNode; children: ReactNode }) {
  return <main style={{ minHeight: 'calc(100svh - var(--participant-nav-clearance, 0px))', background: color.surface.page.value,
    color: color.text.ink.value, fontFamily: `${type.body.family}, ${type.body.fallback}`,
    fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight, padding: space.pageGutter }}>
    <div className="mx-auto max-w-lg" style={{ ...stack, gap: space.gap.loose, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <header style={stack}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: space.gap.default }}>
          <Link href={back} style={{ minBlockSize: tokens.target.standard, minInlineSize: tokens.target.standard,
            display: 'inline-flex', alignItems: 'center', gap: space.gap.default, fontWeight: type.scale.rowTitle.weight,
            color: color.text.ink.value, textDecoration: 'none' }}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width={tokens.icon.sizes.small} height={tokens.icon.sizes.small}
              fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default}><path d="m15 5-7 7 7 7" /></svg>
            Back
          </Link>{headerAction}
        </div>
        {eyebrow}
        <h1 style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`,
          fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight, lineHeight: type.scale.screen.lineHeight }}>{title}</h1>
      </header>
      {children}
    </div>
  </main>
}
