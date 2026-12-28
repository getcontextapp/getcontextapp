'use client'

import { useState } from 'react'
import { ACTIVITY_TILES } from '@/types'
import { Frame } from '@/components/daily-loop/Frame'
import { inset, stack } from '@/components/daily-loop/frame-style'
import { Card, Control } from '@/components/today/primitives'
import tokens from '../../../docs/handoff/design-tokens.json'
import { getWeeklyEncouragement } from '@/lib/weekly-summary'
import type { WeeklySummaryData, WeeklySummaryRole } from '@/lib/weekly-summary'

interface Props {
  summary: WeeklySummaryData
  role: WeeklySummaryRole
}

const { color, space, type, target } = tokens

const STATUS_COLORS = {
  completed: color.affirm.green.value,
  notCompleted: color.section.later.rail,
  skipped: color.caution.clay.value,
}

function polarPoint(center: number, radius: number, angle: number) {
  const radians = (angle - 90) * Math.PI / 180
  return {
    x: center + radius * Math.cos(radians),
    y: center + radius * Math.sin(radians),
  }
}

function describeArc(center: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarPoint(center, radius, endAngle)
  const end = polarPoint(center, radius, startAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`
}

function SegmentedRing({ summary }: { summary: WeeklySummaryData }) {
  const radius = 62
  const gapDegrees = 5
  let cursor = 0
  const segments = [
    { value: summary.completed, color: STATUS_COLORS.completed },
    { value: summary.notCompleted, color: STATUS_COLORS.notCompleted },
    { value: summary.skipped, color: STATUS_COLORS.skipped },
  ]

  return (
    <div
      role="img"
      aria-label={`${summary.completed} completed, ${summary.notCompleted} not completed, ${summary.skipped} skipped`}
      className="relative" style={{ width: '100%', maxWidth: target.mic * 2 }}
    >
      <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden="true">
        <circle cx="80" cy="80" r={radius} fill="none" stroke={color.line.divider.value} strokeWidth="16" />
        {summary.totalPlanned > 0 && segments.map((segment, index) => {
          if (segment.value === 0) return null
          const sweep = (segment.value / summary.totalPlanned) * 360
          const usableGap = Math.min(gapDegrees, Math.max(sweep / 3, 1))
          const startAngle = cursor + usableGap / 2
          const endAngle = cursor + sweep - usableGap / 2
          cursor += sweep
          return (
            <path
              key={index}
              d={describeArc(80, radius, startAngle, endAngle)}
              fill="none"
              stroke={segment.color}
              strokeWidth="16"
              strokeLinecap="round"
            />
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span style={{ fontSize: type.scale.screen.size, fontWeight: type.scale.screen.weight }}>{summary.totalPlanned}</span>
        <span style={{ fontSize: type.scale.caption.size, color: color.text.muted.value }}>planned activities</span>
      </div>
    </div>
  )
}

function CompletionRing({ percent }: { percent: number }) {
  const radius = 25
  const circumference = 2 * Math.PI * radius
  const length = Math.max(0, Math.min(100, percent)) / 100 * circumference

  return (
    <div className="relative mx-auto" style={{ width: target.hero }} aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" stroke={color.affirm.greenSoft.value} strokeWidth="7" />
        {percent > 0 && (
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={STATUS_COLORS.completed}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${length} ${circumference - length}`}
          />
        )}
      </svg>
      <span className="absolute inset-0 grid place-items-center" style={{ fontSize: type.scale.meta.size, fontWeight: type.scale.meta.weight }}>
        {percent}%
      </span>
    </div>
  )
}

function StatCard({
  label,
  value,
  detail,
  icon,
  completionRate,
}: {
  label: string
  value: string
  detail: string
  icon?: string
  completionRate?: number
}) {
  return <div style={{ ...stack, textAlign: 'center', minWidth: 0 }}>
    <strong>{label}</strong>
    {completionRate !== undefined ? <div aria-label={value}><CompletionRing percent={completionRate} /></div>
      : <div><span aria-hidden="true">{icon} </span>{value}</div>}
    <p style={{ fontSize: type.scale.caption.size, color: color.text.muted.value }}>{detail}</p>
  </div>
}

const PERIOD_STYLES = {
  Morning: { color: color.section.later.rail, icon: '🌤️' },
  Afternoon: { color: color.section.upcoming.rail, icon: '☀️' },
  Evening: { color: color.section.completed.rail, icon: '🌙' },
}

function TimeOfDayChart({ periods }: { periods: WeeklySummaryData['periods'] }) {
  const paths = [
    'M 18 92 Q 43 43 92 30',
    'M 108 27 Q 150 15 192 27',
    'M 208 30 Q 257 43 282 92',
  ]
  const positions = [
    { x: 58, iconY: 98, percentY: 126, labelY: 148, countY: 166 },
    { x: 150, iconY: 68, percentY: 96, labelY: 118, countY: 136 },
    { x: 242, iconY: 98, percentY: 126, labelY: 148, countY: 166 },
  ]

  return (
    <div style={{ marginBlockStart: space.rowGap }}>
      <svg viewBox="0 0 300 178" className="w-full" aria-hidden="true">
        {periods.map((period, index) => (
          <g key={period.period}>
            <path
              d={paths[index]}
              fill="none"
              stroke={PERIOD_STYLES[period.period].color}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <text
              x={positions[index].x}
              y={positions[index].iconY}
              textAnchor="middle"
              fontSize={type.scale.section.size}
            >
              {PERIOD_STYLES[period.period].icon}
            </text>
            <text
              x={positions[index].x}
              y={positions[index].percentY}
              textAnchor="middle"
              fontSize={type.scale.section.size}
              fontWeight={type.scale.section.weight}
              fill={color.text.ink.value}
            >
              {period.percent}%
            </text>
            <text
              x={positions[index].x}
              y={positions[index].labelY}
              textAnchor="middle"
              fontSize={type.scale.caption.size}
              fontWeight={type.scale.meta.weight}
              fill={color.text.body.value}
            >
              {period.period}
            </text>
            <text
              x={positions[index].x}
              y={positions[index].countY}
              textAnchor="middle"
              fontSize={type.scale.chip.size}
              fill={color.text.muted.value}
            >
              {period.count} {period.count === 1 ? 'activity' : 'activities'}
            </text>
          </g>
        ))}
      </svg>
      <div className="sr-only">
        {periods.map(period => (
          <p key={period.period}>
            {period.period}: {period.percent}%, {period.count} {period.count === 1 ? 'activity' : 'activities'}
          </p>
        ))}
      </div>
    </div>
  )
}

export default function WeeklySummaryView({ summary, role }: Props) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [showAllCategories, setShowAllCategories] = useState(false)
  const homeHref = role === 'care_partner' ? '/care-partner' : '/mci-user'
  const visibleCategories = showAllCategories ? summary.categories : summary.categories.slice(0, 3)

  return <Frame title="Weekly summary" back={homeHref}>
    <Card title={role === 'care_partner' ? 'The week at a glance' : 'Your week at a glance'} description={summary.dateLabel}>
      <div style={{ ...inset, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'center' }}>
        <SegmentedRing summary={summary} />
        <dl style={stack}>
          {[
            { label: 'Completed', value: summary.completed, ink: STATUS_COLORS.completed },
            { label: 'Not completed', value: summary.notCompleted, ink: STATUS_COLORS.notCompleted },
            { label: 'Skipped', value: summary.skipped, ink: STATUS_COLORS.skipped },
          ].map(({ label, value, ink }) => <div key={label} className="flex justify-between" style={{ gap: space.buttonGap }}>
            <dt><span aria-hidden="true" style={{ color: ink }}>▪ </span>{label}</dt><dd>{value}</dd>
          </div>)}
        </dl>
      </div>
    </Card>

    <Card title="A note about the week" description={getWeeklyEncouragement(summary, role)}>
      <section aria-label="Weekly highlights" style={{ ...inset, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <StatCard label="Completion rate" value={`${summary.completionRate}%`}
          detail={summary.totalPlanned ? `${summary.completed} of ${summary.totalPlanned} planned` : 'No plans recorded'}
          completionRate={summary.completionRate} />
        <StatCard label="Most active day" value={summary.mostActiveDay ?? 'No activity'} icon="⭐"
          detail={summary.mostActiveDay ? `${summary.mostActiveDayCount} marked done` : 'Nothing recorded'} />
        <StatCard label="Days with activity" value={`${summary.daysWithActivity} of 7`} icon="📅"
          detail={`${summary.activityCount} total completed`} />
      </section>
    </Card>
    <Control label={detailsOpen ? 'Hide details about this week' : 'More about this week'}
      pressed={detailsOpen} onClick={() => setDetailsOpen(current => !current)} />
    {detailsOpen && <>
      <Card title="When activities were marked done" description="Based on the time each activity was marked done in Context.">
        <div style={inset}><TimeOfDayChart periods={summary.periods} /></div>
      </Card>
      <Card title="Top activity categories">
        <div style={inset}>
          {!visibleCategories.length && <p>No completed activity categories were recorded.</p>}
          <dl style={stack}>
            {visibleCategories.map(item => {
              const tile = ACTIVITY_TILES.find(candidate => candidate.category === item.category)
              return <div key={item.category} className="flex justify-between" style={{ gap: space.buttonGap }}>
                <dt><span aria-hidden="true">{tile?.icon ?? '📌'} </span>{tile?.label ?? item.category}</dt>
                <dd>{item.count} completed</dd>
              </div>
            })}
          </dl>
          {summary.categories.length > 3 && <Control label={showAllCategories ? 'Show fewer categories' : 'Show all categories'}
            pressed={showAllCategories} onClick={() => setShowAllCategories(current => !current)} />}
        </div>
      </Card>
    </>}
    <Card title="Weekly recap texts" description="Context sends a short recap with a private dashboard link on Sunday mornings.">
      {null}
    </Card>
  </Frame>
}
