'use client'

import { useEffect, useRef } from 'react'
import { mountLanding } from './landing-interactions'

export function LandingBehavior() {
  const marker = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const root = marker.current?.closest('[data-context-site="landing"]')
    if (root) return mountLanding(root)
  }, [])
  return <span ref={marker} hidden />
}
