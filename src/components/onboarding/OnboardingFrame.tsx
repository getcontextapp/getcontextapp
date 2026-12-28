import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { type, color, space, target, radius, nav } = tokens
export const onboardingStack = { display: 'grid', gap: space.gap.loose }
export const onboardingField = {
  fontFamily: 'inherit', fontSize: type.scale.bodyText.size,
  minHeight: target.standard, width: '100%', boxSizing: 'border-box' as const,
  border: `${nav.borderWidth}px solid ${color.line.border.value}`, borderRadius: radius.control,
  padding: space.gap.related, background: color.surface.card.value, color: color.text.ink.value,
}

export function OnboardingFrame({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <main style={{
    minHeight: '100svh', background: color.surface.page.value, color: color.text.ink.value,
    fontFamily: `${type.body.family}, ${type.body.fallback}`, padding: space.pageGutter,
  }}>
    <section className="mx-auto max-w-sm" style={onboardingStack} aria-labelledby="onboarding-heading">
      <header>
        <h1 id="onboarding-heading" tabIndex={-1} style={{
          fontFamily: `${type.display.family}, ${type.display.fallback}`, fontSize: type.scale.screen.size,
          fontWeight: type.scale.screen.weight, lineHeight: type.scale.screen.lineHeight,
        }}>{title}</h1>
        {description && <p style={{ marginTop: space.gap.related }}>{description}</p>}
      </header>
      {children}
    </section>
  </main>
}
