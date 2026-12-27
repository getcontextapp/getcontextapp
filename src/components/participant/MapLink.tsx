'use client'

import { Control } from '@/components/today/primitives'

export function MapLink({ place }: { place: string }) {
  return <Control label="Open in Maps" name={`Open ${place} in Maps`} onClick={() => {
    const url = new URL('https://www.google.com/maps/search/')
    url.searchParams.set('api', '1')
    url.searchParams.set('query', place)
    window.open(url.href, '_blank', 'noopener,noreferrer')
  }} />
}
