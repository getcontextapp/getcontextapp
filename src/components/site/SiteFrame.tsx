import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import tokens from '../../../docs/handoff/design-tokens.json'
import styles from './site.module.css'

const { type, space, color, target, button, nav, radius } = tokens
export const contentStack = { display: 'grid', gap: space.sectionGap }
export const sectionTitle = { fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight, lineHeight: type.scale.screen.lineHeight }
const navigation = [['How it works', '/how'], ['For care partners', '/care'], ['Pricing', '/home#pricing'], ['Support', '/support']] as const
const footer = [
  ['Product', [...navigation.slice(0, 3), ['Get started', '/auth/login']]],
  ['Help', [['Support', '/support'], ['Contact', 'mailto:getcontextapp@gmail.com'], ['Accessibility', '/accessibility']]],
  ['Legal', [['Privacy', '/privacy'], ['Terms', '/terms'], ['What Context keeps', '/privacy#what-is-saved']]],
] as const
const theme = {
  '--site-ink': color.text.ink.value, '--site-copy': color.text.body.value, '--site-paper': color.surface.band.value,
  '--site-white': color.surface.card.value, '--site-accent': color.affirm.green.value, '--site-blue': color.section.upcoming.header,
  '--site-night-blue': color.section.upcoming.ink, '--site-line': color.line.control.value,
  '--site-gap': `${space.sectionGap}px`, '--site-gutter': `${space.pageGutter}px`, '--site-row': `${space.rowGap}px`,
  '--site-card-pad': `${space.cardPadding}px`, '--site-target': `${target.standard}px`, '--site-pill': `${radius.chip}px`,
  '--site-radius': `${radius.card}px`, '--site-border': `${nav.borderWidth}px`,
  '--site-body': `${type.scale.bodyText.size}px`, '--site-hero': `${type.scale.hero.size}px`,
  '--site-title': `${type.scale.screen.size}px`, '--site-section': `${type.scale.section.size}px`,
  '--site-caption': `${type.scale.caption.size}px`, '--site-control': `${button.scale.standard.fontSize}px`,
  '--site-weight': type.scale.hero.weight, '--site-label-weight': button.scale.standard.weight,
  '--site-leading': type.scale.bodyText.lineHeight, '--site-tight': type.scale.hero.lineHeight,
  fontFamily: `${type.body.family}, ${type.body.fallback}`,
} as CSSProperties

export function SiteLink({ href, children, primary = false }: { href: string; children: ReactNode; primary?: boolean }) {
  return <Link href={href} className={primary ? styles.pill : styles.link}>{children}</Link>
}

export function SiteFrame({ children, landing = false }: { children: ReactNode; landing?: boolean }) {
  return <div style={theme} className={styles.site} data-landing={landing}>
    <a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/home" className={styles.wordmark}>Context</Link>
        <nav aria-label="Main navigation" className={styles.nav}>
          {(landing ? navigation.slice(0, 3) : navigation).map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <SiteLink href="/auth/login" primary>Get started</SiteLink>
      </div>
    </header>
    <main id="main-content" className={landing ? undefined : styles.article}>{children}</main>
    <footer className={styles.footer}><div className={styles.container}>
      <div className={styles.footerGrid}>
        <div><Link href="/home" className={styles.wordmark}>Context</Link><p>A place to put your day.</p></div>
        {footer.map(([title, links]) => <nav key={title} aria-label={title}><strong>{title}</strong>
          {links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>)}
      </div>
      <p className={styles.disclaimer}>© 2026 Context. Not a medical device and not a substitute for care. For anything that matters, set an alarm on your phone as well.</p>
    </div></footer>
  </div>
}

export function SiteHeading({ children }: { children: ReactNode }) {
  return <h1 className={styles.heading}>{children}</h1>
}

export function SiteSection({ title, children, rule = false }: { title: string; children: ReactNode; rule?: boolean }) {
  return <section className={rule ? styles.ruledSection : styles.articleSection}><h2>{title}</h2>{children}</section>
}
