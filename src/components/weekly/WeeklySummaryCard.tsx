import { Open } from '@/components/participant/Navigation'
import { Card } from '@/components/today/primitives'
import { inset } from '@/components/daily-loop/frame-style'

interface Props {
  href: string
  role: 'mci_user' | 'care_partner'
}

export default function WeeklySummaryCard({ href, role }: Props) {
  return <Card title="Weekly summary" description={role === 'care_partner'
    ? 'See the completed week at a glance'
    : 'See how your completed week went'}>
    <div style={inset}><Open href={href} label="View weekly summary" /></div>
  </Card>
}
