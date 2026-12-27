import { Frame } from '@/components/daily-loop/Frame'
import { Open } from '@/components/participant/Navigation'

export default function NewPhonePage() {
  return <Frame title="Welcome back" back="/auth/login">
    <p>Sign in with the mobile number or email you used before. Your saved days and reflections are on your account.</p>
    <Open href="/auth/login" label="Sign in on this phone" />
    <Open href="/auth/no-code" label="My number has changed" />
  </Frame>
}
