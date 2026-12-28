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
    color: color.text.body.value, fontFamily: `${type.body.family}, ${type.body.fallback}`, padding: space.pageGutter }}>
    <div className="mx-auto max-w-lg" style={{ ...stack, gap: space.sectionGap }}>
      <header style={stack}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: space.buttonGap }}>
          <Control label="Back" onClick={() => router.push(back)} />{headerAction}
        </div>
        {eyebrow}
        <h1 style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`,
          fontSize: type.scale.hero.size, fontWeight: type.scale.hero.weight, lineHeight: type.scale.hero.lineHeight }}>{title}</h1>
      </header>
      {children}
    </div>
  </main>
}
