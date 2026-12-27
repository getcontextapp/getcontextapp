'use client'

import { useState, useSyncExternalStore } from 'react'
import { Advisory, Control } from '@/components/today/primitives'

type Schedule = {
  planned_for: string
  expected_period: string
  expected_time: string | null
  reminder_window_start: string | null
  reminder_window_end: string | null
}
type UndoMove = { id: string; day: string; message: string; schedule: Schedule }
const undoKey = 'context.today.move-undo'

export function rememberMove(move: UndoMove) {
  try {
    sessionStorage.setItem(undoKey, JSON.stringify(move))
    window.dispatchEvent(new Event(undoKey))
  } catch {
    // The move result still offers Undo if browser storage is unavailable.
  }
}

export function forgetMove() {
  try {
    sessionStorage.removeItem(undoKey)
    window.dispatchEvent(new Event(undoKey))
  } catch {
    // Browser storage may be unavailable.
  }
}

export function restoreMove(id: string, schedule: Schedule) {
  return fetch('/api/planned-activities', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, action: 'update', ...schedule }),
  })
}

function subscribe(onChange: () => void) {
  window.addEventListener(undoKey, onChange)
  return () => window.removeEventListener(undoKey, onChange)
}

function readMove() {
  try {
    return sessionStorage.getItem(undoKey)
  } catch {
    return null
  }
}

const serverMove = () => null

export function MoveUndo({ today, refresh }: { today: string; refresh: () => void }) {
  const stored = useSyncExternalStore(subscribe, readMove, serverMove)
  const item = stored ? JSON.parse(stored) as UndoMove : null
  const move = item?.day === today ? item : null
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  if (!move) return null

  async function undo(item: UndoMove) {
    if (pending || item.day !== today) return
    setPending(true)
    setError(false)
    try {
      if (!(await restoreMove(item.id, item.schedule)).ok) throw new Error()
      forgetMove()
      refresh()
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return <Advisory message={move.message} limit="The rest of your plan stays the same."
    actions={<>
      <Control label="Undo" disabled={pending} onClick={() => void undo(move)} />
      {error && <p role="alert">Context could not restore the previous time. Please try again.</p>}
    </>} />
}
