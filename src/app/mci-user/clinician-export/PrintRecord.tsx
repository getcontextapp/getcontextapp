'use client'

import { Control } from '@/components/today/primitives'

export function PrintRecord() {
  return <div className="print:hidden"><Control label="Print or save as PDF" onClick={() => window.print()} /></div>
}
