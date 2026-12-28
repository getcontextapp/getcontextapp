import { Frame } from '@/components/daily-loop/Frame'
import { detailRow, inset, stack } from '@/components/daily-loop/frame-style'
import { ActionPair, Card } from '@/components/today/primitives'
import tokens from '../../../../../docs/handoff/design-tokens.json'

const { color, radius, space, type } = tokens
const bubble = { borderRadius: radius.bandRow, padding: space.rowGap, maxWidth: '80%' }
const stamp = { fontSize: type.scale.caption.size, color: color.text.muted.value }
const question = { ...bubble, justifySelf: 'end', color: color.surface.card.value, background: color.text.body.value }

export default function AskPage() {
  return <Frame title="Ask Context" back="/mci-user/help"
    eyebrow={<p style={{ ...bubble, justifySelf: 'start', background: color.caution.claySoft.value,
      color: color.caution.clayInk.value, fontSize: type.scale.caption.size }}>Not built yet</p>}>
    <section aria-label="Example conversation" style={stack}>
      <div style={question}>What was I supposed to do about the pharmacy?</div>
      <p style={{ ...stamp, textAlign: 'end' }}>2:14 in the afternoon</p>
      <p style={{ ...bubble, background: color.surface.band.value }}>
        On Tuesday you told me the refill is ready after Tuesday, and to ask for the ninety day supply.
      </p>
      <p style={stamp}>2:14 in the afternoon</p>
      <p style={question}>Remind me Monday morning</p>
      <p style={{ ...stamp, textAlign: 'end' }}>2:15 in the afternoon</p>
      <Card title="Context wants to add">
        <div style={inset}>
          <strong>“Call the pharmacy”</strong>
          <p>Monday morning, no time set.</p>
          <ActionPair primary={{ label: 'Yes, add it', disabled: true }} secondary={{ label: 'No', disabled: true }} />
        </div>
      </Card>
      <p>Nothing is saved until you say yes.</p>
    </section>
    <section aria-labelledby="ask-limits" style={detailRow}>
      <h2 id="ask-limits" style={{ fontSize: type.scale.section.size, fontWeight: type.scale.section.weight }}>What it can and cannot do</h2>
      <p>It answers only from what you told Context and what is on your linked calendars. It does not know anything else about you and it does not look things up.</p>
      <p>It asks before adding, changing or sending anything. Every time, with no setting to turn that off.</p>
      <p>No study has tested a feature like this with people living with memory changes. It will be tested before it ships.</p>
    </section>
  </Frame>
}
