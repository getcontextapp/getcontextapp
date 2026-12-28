import type { Metadata, Viewport } from 'next'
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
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
