'use client'

import tokens from '../../../docs/handoff/design-tokens.json'
import { Control } from './Control'

const { button, color } = tokens

const navLabels = ['Today', 'Add', 'Find', 'Help'] as const
type Destination = typeof navLabels[number]
const navPaths: Record<Destination, string> = {
  Today: 'M4 6h16v14H4z M4 10h16 M8 3v6 M16 3v6',
  Add: 'M12 5v14 M5 12h14',
  Find: 'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  Help: 'M12 21s7-6.3 7-11.4A7 7 0 0 0 5 9.6C5 14.7 12 21 12 21z',
}

export function BottomNav({ active, destinations, onMicrophone }: {
  active: Destination; destinations: Record<Destination, string>; onMicrophone?: () => void
}) {
  return <nav aria-label="Main navigation" className="context-bottom-nav" style={{ position: 'fixed', insetInline: 0, insetBlockEnd: 0,
    maxInlineSize: tokens.layout.screenWidth, marginInline: 'auto', zIndex: 30,
    paddingBlockEnd: 'env(safe-area-inset-bottom, 0px)', background: color.surface.card.value }}>
    {onMicrophone && <div style={{ position: 'absolute', insetInline: '0', insetBlockEnd: '100%', display: 'grid', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ pointerEvents: 'auto', display: 'grid', minWidth: tokens.target.mic, minHeight: tokens.target.mic }}>
        <Control label={<svg aria-hidden="true" viewBox="0 0 24 24" width={tokens.icon.sizes.mic} height={tokens.icon.sizes.mic}
          fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default} strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0Z M5 10a7 7 0 0 0 14 0 M12 17v4 M9 21h6" />
        </svg>} name="Speak to Context" variant="hero" onClick={onMicrophone} />
      </div>
    </div>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', padding: `${tokens.nav.paddingY}px ${tokens.nav.paddingX}px`,
      borderBlockStart: `1px solid ${color.line.border.value}` }}>
      {navLabels.map(label => <a key={label} href={destinations[label]} aria-current={active === label ? 'page' : undefined}
        style={{ minHeight: tokens.nav.height, display: 'grid', justifyItems: 'center', alignContent: 'center',
          gap: tokens.nav.gap, textDecoration: 'none', borderBlockStart: `${tokens.nav.borderWidth}px solid ${active === label ? color.text.ink.value : 'transparent'}`, color: active === label ? color.text.ink.value : color.text.secondary.value,
          fontSize: tokens.nav.labelSize, lineHeight: button.scale.standard.lineHeight, fontWeight: active === label ? button.scale.hero.weight : tokens.nav.labelWeight }}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width={tokens.icon.sizes.nav} height={tokens.icon.sizes.nav}
          fill="none" stroke="currentColor" strokeWidth={tokens.icon.strokeWidth.default} strokeLinecap="round" strokeLinejoin="round">
          <path d={navPaths[label]} />
          {label === 'Help' && <circle cx="12" cy="9.5" r="2.5" />}
        </svg>
        {label}
      </a>)}
    </div>
  </nav>
}
