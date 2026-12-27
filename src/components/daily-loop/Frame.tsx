'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { Control } from '@/components/today/primitives'
import tokens from '../../../docs/handoff/design-tokens.json'

const { color, space, type, nav, target, radius } = tokens
export const stack = { display: 'grid', gap: space.rowGap }
export const inset = { ...stack, padding: space.cardPadding }
export const detailRow = {
  ...stack, paddingBlock: space.rowGap, borderBlockStart: `${nav.borderWidth}px solid ${color.line.border.value}`,
}
export const field = {
  font: 'inherit', minHeight: target.standard, width: '100%', boxSizing: 'border-box' as const,
  padding: space.rowGap, borderRadius: radius.control,
  border: `${nav.borderWidth}px solid ${color.line.control.value}`,
  background: color.surface.card.value, color: color.text.ink.value,
}

export function Frame({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  const router = useRouter()
  return <main style={{ minHeight: '100svh', background: color.surface.page.value,
    color: color.text.body.value, fontFamily: `${type.body.family}, ${type.body.fallback}`, padding: space.pageGutter }}>
    <div className="mx-auto max-w-lg" style={{ ...stack, gap: space.sectionGap }}>
      <header style={stack}>
        <div><Control label="Back" onClick={() => router.push(back)} /></div>
        <h1 style={{ fontFamily: `${type.display.family}, ${type.display.fallback}`,
          fontSize: type.scale.hero.size, fontWeight: type.scale.hero.weight, lineHeight: type.scale.hero.lineHeight }}>{title}</h1>
      </header>
      {children}
    </div>
  </main>
}

export function writtenClock(hours: number, minutes: number) {
  const time = minutes ? `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}` : `${hours % 12 || 12}`
  return `${time} in the ${hours < 12 ? 'morning' : hours < 18 ? 'afternoon' : 'evening'}`
}

export function writtenDate(date: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))
}
