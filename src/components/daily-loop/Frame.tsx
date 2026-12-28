'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { Control } from '@/components/today/primitives'
import tokens from '../../../docs/handoff/design-tokens.json'

import { stack } from './frame-style'
export { stack, inset, detailRow, field, writtenClock, writtenDate } from './frame-style'

const { color, space, type } = tokens
export function Frame({ title, back, eyebrow, headerAction, children }: { title: string; back: string; eyebrow?: ReactNode; headerAction?: ReactNode; children: ReactNode }) {
  const router = useRouter()
  return <main style={{ minHeight: '100svh', background: color.surface.page.value,
    color: color.text.ink.value, fontFamily: `${type.body.family}, ${type.body.fallback}`,
    fontSize: type.scale.bodyText.size, lineHeight: type.scale.bodyText.lineHeight, padding: space.pageGutter }}>
    <div className="mx-auto max-w-lg" style={{ ...stack, gap: space.gap.loose, gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <header style={stack}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: space.gap.default }}>
          <Control label="Back" onClick={() => router.push(back)} />{headerAction}
        </div>
        {eyebrow}
        <h1 style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`,
          fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight, lineHeight: type.scale.screen.lineHeight }}>{title}</h1>
      </header>
      {children}
    </div>
  </main>
}
