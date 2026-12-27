import { Frame } from '@/components/daily-loop/Frame'
import { inset } from '@/components/daily-loop/frame-style'
import { Card } from '@/components/today/primitives'
import { buildMorningPrompt, buildPersonalDailySummaryMessage, SMS_OPT_OUT_FOOTER } from '@/lib/sms-templates'
import { APP_URL } from '@/lib/sms'
import { participant } from '../../participant-data'

export default async function TextsPage() {
  await participant()
  const morning = buildMorningPrompt('Sam', [{ label: 'Call the clinic', expected_time: '15:00' }])
  const evening = buildPersonalDailySummaryMessage('Sam', 'Tuesday', [{ label: 'Call the clinic', occurred_at: '' }], 0, APP_URL)
  return <Frame title="Your text messages" back="/mci-user/settings">
    <Card title="What Context sends" description="These examples show what a text from Context can look like.">
      <div style={inset}><h3>Morning</h3><blockquote className="whitespace-pre-wrap break-words">{morning}</blockquote>
        <h3>Evening</h3><blockquote className="whitespace-pre-wrap break-words">{evening}</blockquote></div>
    </Card>
    <Card title="What you can send back"><div style={inset}>
      <p>Reply with something you want to do, like “3pm call the clinic.” In the evening, you can reply with words for your recap.</p>
      <p>{SMS_OPT_OUT_FOOTER}</p>
    </div></Card>
  </Frame>
}
