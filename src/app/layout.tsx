import type { Metadata, Viewport } from 'next'
import type { CSSProperties } from 'react'
import './globals.css'
import tokens from '../../docs/handoff/design-tokens.json'
import { RouteFonts } from './RouteFonts'

export const metadata: Metadata = {
  title: 'Context',
  description: 'Cognitive continuity for everyday life',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Context',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
}

export const viewport: Viewport = {
  themeColor: tokens.color.surface.page.value,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

const appTokens = {
  '--context-page': tokens.color.surface.page.value,
  '--context-border': tokens.color.line.border.value,
  '--context-faint': tokens.color.line.faint.value,
  '--context-green': tokens.color.affirm.green.value,
  '--context-ink': tokens.color.text.ink.value,
  '--context-muted': tokens.color.text.muted.value,
  '--context-secondary': tokens.color.text.secondary.value,
  '--context-card-radius': `${tokens.radius.card}px`,
  '--context-pill-radius': `${tokens.radius.pill}px`,
  '--context-focus-width': `${tokens.icon.strokeWidth.default}px`,
  '--context-display-size': `${tokens.type.scale.display.size}px`,
  '--context-display-line': tokens.type.scale.display.lineHeight,
  '--context-heading-size': `${tokens.type.scale.screen.size}px`,
  '--context-heading-line': tokens.type.scale.screen.lineHeight,
  '--context-subhead-size': `${tokens.type.scale.sentence.size}px`,
  '--context-subhead-line': tokens.type.scale.sentence.lineHeight,
  '--context-bold': tokens.type.scale.rowTitle.weight,
} as CSSProperties

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={appTokens}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <RouteFonts />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="font-sans min-h-svh" style={{ background: tokens.color.surface.page.value, color: tokens.color.text.ink.value }}>
        {children}
      </body>
    </html>
  )
}
