import { redirect } from 'next/navigation'

/** Backwards-compatible SMS destination; Recap opens the shared reflection editor. */
export default function ReflectionRedirectPage() {
  redirect('/mci-user/recap')
}
