'use client'

import { useSyncExternalStore } from 'react'

const key = 'context.voice.hide-live-words'
function subscribe(listener: () => void) {
  window.addEventListener(key, listener)
  return () => window.removeEventListener(key, listener)
}

function read() {
  try { return sessionStorage.getItem(key) !== '1' } catch { return true }
}

export function useLiveWords() {
  return useSyncExternalStore(subscribe, read, () => true)
}

export function setLiveWords(visible: boolean) {
  try {
    sessionStorage.setItem(key, visible ? '0' : '1')
    window.dispatchEvent(new Event(key))
    return true
  } catch {
    return false
  }
}
