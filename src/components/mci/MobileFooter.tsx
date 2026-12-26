'use client'

import Link from 'next/link'
import designTokens from '../../../docs/handoff/design-tokens.json'

function TodayIcon() {
  return <svg aria-hidden="true" width={designTokens.icon.sizes.nav} height={designTokens.icon.sizes.nav} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19 7" /></svg>
}

export function CalendarIcon() {
  return <svg aria-hidden="true" width={designTokens.icon.sizes.nav} height={designTokens.icon.sizes.nav} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
}

function SettingsIcon() {
  return <svg aria-hidden="true" width={designTokens.icon.sizes.nav} height={designTokens.icon.sizes.nav} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" /></svg>
}

function NotesIcon() {
  return <svg aria-hidden="true" width={designTokens.icon.sizes.nav} height={designTokens.icon.sizes.nav} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3h9l5 5v13H5z" /><path d="M14 3v5h5" /><path d="M8.5 13h7M8.5 17h5" /></svg>
}

export default function MobileFooter({ active = 'home', onSettings }: { active?: 'home' | 'calendar' | 'notes'; onSettings?: () => void }) {
  const activeColor = designTokens.color.affirm.green.value
  const muted = designTokens.color.text.faint.value
  const border = designTokens.color.line.border.value
  const surface = designTokens.color.surface.card.value
  const nav = designTokens.nav
  const labelStyle = { fontSize: nav.labelSize, lineHeight: 1, fontWeight: nav.labelWeight }
  return <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-30 safe-bottom" style={{ borderTop: `${nav.borderWidth}px solid ${border}`, backgroundColor: surface }}>
    <div className="mx-auto grid max-w-lg grid-cols-4" style={{ padding: `${nav.paddingY}px ${nav.paddingX}px` }}>
      <Link href="/mci-user" aria-current={active === 'home' ? 'page' : undefined} className="flex flex-col items-center justify-center" style={{ minHeight: nav.height, gap: nav.gap, color: active === 'home' ? activeColor : muted }}>
        <TodayIcon /><span style={labelStyle}>Today</span>
      </Link>
      <Link href="/mci-user/calendar" aria-current={active === 'calendar' ? 'page' : undefined} className="flex flex-col items-center justify-center" style={{ minHeight: nav.height, gap: nav.gap, color: active === 'calendar' ? activeColor : muted }}>
        <CalendarIcon /><span style={labelStyle}>Calendar</span>
      </Link>
      <Link href="/mci-user#daily-reflection" aria-current={active === 'notes' ? 'page' : undefined} className="flex flex-col items-center justify-center" style={{ minHeight: nav.height, gap: nav.gap, color: active === 'notes' ? activeColor : muted }}>
        <NotesIcon /><span style={labelStyle}>Notes</span>
      </Link>
      {onSettings ? <button type="button" onClick={onSettings} aria-label="Open settings" className="flex flex-col items-center justify-center" style={{ minHeight: nav.height, gap: nav.gap, color: muted }}><SettingsIcon /><span style={labelStyle}>Settings</span></button> : <Link href="/mci-user?settings=1" className="flex flex-col items-center justify-center" style={{ minHeight: nav.height, gap: nav.gap, color: muted }}><SettingsIcon /><span style={labelStyle}>Settings</span></Link>}
    </div>
  </nav>
}
