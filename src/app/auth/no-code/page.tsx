import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'

export default function NoCodePage() {
  return <Frame title="If the message does not come" back="/auth/login">
    <Card title="Things to check"><div style={inset}>
      <p>Check the number you entered. Wait a few minutes for the message. On the sign-in screen, you can ask for another code.</p>
      <Open href="/auth/login" label="Check my number and try again" />
    </div></Card>
    <Card title="If your number has changed"><div style={inset}>
      <p>If you can still use the email linked to your account, sign in with it. Otherwise, ask Context support about getting back into your account.</p>
      <Open href="/auth/login" label="Sign in with email" />
      <Open href="mailto:getcontextapp@gmail.com?subject=Help%20signing%20in%20to%20Context" label="Email Context support" />
    </div></Card>
  </Frame>
}
