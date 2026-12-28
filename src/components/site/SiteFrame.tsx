import Link from 'next/link'
import type { ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'

const { type, space, color, target, button, nav } = tokens
export const contentStack = { display: 'grid', gap: space.sectionGap }
const display = `${type.display.family}, ${type.display.fallback}`
export const sectionTitle = { fontFamily: display, fontSize: type.scale.screen.size,
  fontWeight: type.scale.screen.weight, lineHeight: type.scale.screen.lineHeight }
const links = [
  ['How it works', '/how'], ['For care partners', '/care'], ['Privacy', '/privacy'],
  ['Terms', '/terms'], ['Accessibility', '/accessibility'], ['Support', '/support'],
] as const
const linkStyle = { display: 'inline-flex', alignItems: 'center', minHeight: target.standard,
  minWidth: target.standard, paddingInline: space.rowGap, color: color.text.link.value, textDecoration: 'underline' }

export function SiteLink({ href, children, primary = false }: { href: string; children: ReactNode; primary?: boolean }) {
  return <Link href={href} style={primary ? {
    ...linkStyle, minHeight: button.scale.hero.minHeight, fontSize: button.scale.hero.fontSize,
    fontWeight: button.scale.hero.weight, lineHeight: button.scale.hero.lineHeight, borderRadius: button.scale.hero.radius,
    background: color.affirm.green.value, color: color.surface.page.value, textDecoration: 'none',
  } : linkStyle}>{children}</Link>
}

export function SiteFrame({ children }: { children: ReactNode }) {
  return <div style={{ background: color.surface.page.value, color: color.text.body.value,
    fontFamily: `${type.body.family}, ${type.body.fallback}`, fontSize: type.scale.bodyText.size,
    lineHeight: type.scale.bodyText.lineHeight, minHeight: '100svh' }}>
    <div className="mx-auto max-w-3xl" style={{ ...contentStack, padding: space.pageGutter }}>
      <a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>
      <header style={{ ...contentStack, borderBottom: `${nav.borderWidth}px solid ${color.line.border.value}` }}>
        <Link href="/home" style={{ ...linkStyle, ...sectionTitle }}>Context</Link>
        <nav aria-label="Main navigation" className="flex flex-wrap">{links.map(([label, href]) =>
          <SiteLink key={href} href={href}>{label}</SiteLink>)}
          <SiteLink href="/auth/login">Sign in</SiteLink>
        </nav>
      </header>
      <main id="main-content" style={contentStack}>{children}</main>
      <footer style={{ ...contentStack, borderTop: `${nav.borderWidth}px solid ${color.line.border.value}` }}>
        <p>© Context. A support tool, not a medical device.</p>
        <SiteLink href="mailto:getcontextapp@gmail.com">Email Context</SiteLink>
      </footer>
    </div>
  </div>
}

export function SiteHeading({ children }: { children: ReactNode }) {
  const scale = type.scale.hero
  return <h1 style={{ fontFamily: display, fontSize: scale.size, fontWeight: scale.weight,
    lineHeight: scale.lineHeight, letterSpacing: scale.letterSpacing }}>{children}</h1>
}
