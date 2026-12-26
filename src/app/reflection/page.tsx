import { redirect } from 'next/navigation'

/** Backwards-compatible SMS destination; the reflection lives on Today. */
export default function ReflectionRedirectPage() {
  redirect('/mci-user#daily-reflection')
}
