import ActionPair, { BottomNav, Capture, CardActions, ChoiceGrid, Control, SentenceConfirm, Sheet, Toggle } from './ActionPair'
import { Advisory, Band, BandCard, Card, Row, SourceChip, Timeline } from './Band'

const noop = () => {}
const action = { label: 'Done', onClick: noop }
const source = { kind: 'appointment', label: 'From your Google calendar' } as const
const row = <Row title="Physiotherapy" time="2 in the afternoon" timeFixed source={source}
  description="Elm Street clinic · Leave by 1:25pm" property="Repeats every two weeks" />

export const fixtures = {
  ActionPair: { board: 'E61Ask', reference: 'Yes, add it', render: <ActionPair primary={{ ...action, label: 'Yes, add it' }} secondary={{ ...action, label: 'No' }} /> },
  CardActions: { board: 'E4Appointment', reference: 'I went', render: <CardActions item={{ type: 'appointment', owned_by_context: false, time_has_passed: true }} onAction={noop} /> },
  Band: { board: 'E1Today', reference: 'The rest of today', render: <Band label="Upcoming" tone="upcoming" count="next 1"><BandCard tone="upcoming">{row}</BandCard></Band> },
  Row: { board: 'E1Today', reference: 'Physiotherapy', render: row },
  Card: { board: 'E1Today', reference: 'Finished today', render: <Card title="Today" right="1 item">{row}</Card> },
  SourceChip: { board: 'E4Appointment', reference: 'Your Google calendar', render: <SourceChip {...source} /> },
  Advisory: { board: 'E4Appointment', reference: 'Your Google calendar stays the same.', render: <Advisory message="Context will remind you an hour before." limit="The appointment itself has not moved." /> },
  Sheet: { board: 'E5NewTime', reference: 'Pick a day and a time', render: <Sheet open title="Which day?" description="Pick a day and a time." action={{ ...action, label: 'Move it' }} onCancel={noop}><p>Tomorrow</p></Sheet> },
  ChoiceGrid: { board: 'E5NewTime', reference: 'Which day', render: <ChoiceGrid label="Which day?" selected="today" options={[{ value: 'today', label: 'Later today' }, { value: 'tomorrow', label: 'Tomorrow' }]} onSelect={noop} /> },
  Toggle: { board: 'E18Access', reference: 'See what is on your day', render: <Toggle label="See what is on your day" description="Times and names of things on your list." checked onChange={noop} /> },
  BottomNav: { board: 'E1Today', reference: 'Today', render: <BottomNav active="Today" destinations={{ Today: '#today', Add: '#add', Find: '#find', Help: '#help' }} /> },
  Capture: { board: 'E1Today', reference: 'Put something in', render: <Capture onOpen={noop} /> },
  SentenceConfirm: { board: 'E3Check', reference: 'What you told Context', render: <SentenceConfirm sentences={[{ id: 'physio', parts: ['Physiotherapy at Elm Street clinic, ', { field: 'time', text: '2 in the afternoon' }, ', just once.'] }]} onEdit={noop} onConfirm={noop} onChange={noop} /> },
  Timeline: { board: 'E50Trip', reference: '20 minutes to the chemist', render: <Timeline stops={[{ id: 'physio', title: 'Physiotherapy', time: '2pm', next: { kind: 'travel', text: '20 minutes to the chemist' } }, { id: 'chemist', title: 'Pick up the prescription', time: '2:50pm' }]} /> },
} as const

export const taskControls = <Band label="In progress" tone="progress"><BandCard tone="progress">
  <Row title="Water the plants" time="Any time" actions={<CardActions item={{ type: 'task', in_progress: true }} onAction={noop} />} />
</BandCard></Band>

export const heroControl = <Control label="Need Help Remembering?" variant="hero" onClick={noop} />
