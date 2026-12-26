'use client'

import designTokens from '../../../docs/handoff/design-tokens.json'

type ActionBlockProps = {
  onDone: () => void
  onProgress?: () => void
  progressActive?: boolean
  onMove?: () => void
  onMore: () => void
  busy?: boolean
}

function ArrowIcon() {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h14" /><path d="m13 6 6 6-6 6" /></svg>
}

function CheckIcon() {
  return <svg aria-hidden="true" width={designTokens.button.control.iconSize} height={designTokens.button.control.iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="m8.2 12.2 2.6 2.6 5-5.4" /></svg>
}

function ProgressIcon({ stop }: { stop: boolean }) {
  return stop
    ? <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h10a5 5 0 0 1 0 10h-4" /><path d="m7.5 5.5-3.5 3.5 3.5 3.5" /></svg>
    : <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M10.2 8.6 15.4 12l-5.2 3.4" /></svg>
}

export default function ActionBlock({ onDone, onProgress, progressActive = false, onMove, onMore, busy = false }: ActionBlockProps) {
  const { control, scale, levels } = designTokens.button
  const primaryStyle = { minHeight: control.minHeight, padding: `0 ${control.paddingX}px`, borderRadius: control.radius, backgroundColor: levels['1'].fill, color: levels['1'].ink, fontSize: scale.standard.fontSize, fontWeight: scale.standard.weight, lineHeight: scale.standard.lineHeight, gap: control.gap }
  const stateStyle = { minHeight: control.minHeight, padding: `0 ${control.paddingX}px`, borderRadius: control.radius, border: `1.5px solid ${levels['2'].border}`, backgroundColor: levels['2'].fill, color: levels['2'].ink, fontSize: scale.standard.fontSize, fontWeight: scale.standard.weight, lineHeight: scale.standard.lineHeight, gap: control.gap }
  const arrangementStyle = { minHeight: control.minHeight, padding: `0 ${control.paddingX}px`, borderRadius: control.radius, border: `1.5px solid ${levels['3'].border}`, backgroundColor: levels['3'].fill, color: levels['3'].ink, fontSize: scale.standard.fontSize, fontWeight: scale.standard.weight, lineHeight: scale.standard.lineHeight, gap: control.gap }
  return <div style={{ marginTop: designTokens.card.gapActions, display: 'flex', flexDirection: 'column', gap: designTokens.space.rowGap }}>
    <div className="grid grid-cols-2" style={{ gap: designTokens.space.rowGap }}>
      <button type="button" onClick={onDone} disabled={busy} style={primaryStyle} className="flex items-center justify-center whitespace-nowrap disabled:opacity-60 focus:outline-none focus:ring-4 focus:ring-sage-300/60"><CheckIcon />Done</button>
      {onProgress && <button type="button" aria-pressed={progressActive} onClick={onProgress} disabled={busy} style={stateStyle} className="flex items-center justify-center whitespace-nowrap focus:outline-none focus:ring-4 focus:ring-sage-300/60 disabled:opacity-60"><ProgressIcon stop={progressActive} />{progressActive ? 'Stop' : 'In progress'}</button>}
    </div>
    {onMove && <div className="grid grid-cols-2" style={{ gap: designTokens.space.rowGap }}><button type="button" onClick={onMove} disabled={busy} style={arrangementStyle} className="flex items-center justify-center whitespace-nowrap focus:outline-none focus:ring-4 focus:ring-sage-300/60 disabled:opacity-60"><ArrowIcon />Move</button><a href="#more-options" onClick={event => { event.preventDefault(); onMore() }} style={arrangementStyle} className="flex items-center justify-center whitespace-nowrap focus:outline-none focus:ring-4 focus:ring-sage-300">More options</a></div>}
    {!onMove && <a href="#more-options" onClick={event => { event.preventDefault(); onMore() }} style={{ ...arrangementStyle, color: levels['3'].ink }} className="inline-flex items-center justify-center whitespace-nowrap focus:outline-none focus:ring-4 focus:ring-sage-300">More options</a>}
  </div>
}
