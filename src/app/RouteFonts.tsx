'use client'

import { usePathname } from 'next/navigation'

const publicRoutes = new Set(['/', '/home', '/how', '/care', '/privacy', '/terms', '/support', '/accessibility'])
const siteFonts = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700&display=swap'
const appFonts = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Outfit:wght@400;500;600;700&display=swap'

export function RouteFonts() {
  const isPublic = publicRoutes.has(usePathname())
  return <link rel="stylesheet" href={isPublic ? siteFonts : appFonts} />
}
