import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Open } from '@/components/participant/Navigation'
import { FlatGroup } from '@/components/participant/FlatList'

export default function NoCodePage() {
  return <Frame title="If the message does not come" back="/auth/login">
    <FlatGroup title="Things to check"><div style={inset}>
      <strong>Check the number</strong>
      <Open href="/auth/login" label="Change the number" />
      <strong>Wait two minutes</strong>
      <p>Messages can be slow. You can ask for another code from the sign-in screen.</p>
      <Open href="/auth/login" label="Go to sign-in" />
    </div></FlatGroup>
    <FlatGroup title="If your number has changed"><div style={inset}>
      <p>If you can still use the email linked to your account, sign in with it. Otherwise, ask Context support about getting back into your account.</p>
      <Open href="/auth/login?method=email" label="Sign in with email" />
      <Open href="/auth/login?method=email&new=1" label="Start with email" />
      <Open href="mailto:getcontextapp@gmail.com?subject=Help%20signing%20in%20to%20Context" label="Email Context support" />
    </div></FlatGroup>
  </Frame>
}
