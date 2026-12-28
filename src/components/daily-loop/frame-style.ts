import tokens from '../../../docs/handoff/design-tokens.json'

const { color, space, nav, target, radius } = tokens
export const stack = { display: 'grid', gap: space.rowGap }
export const inset = { ...stack, padding: space.cardPadding }
export const detailRow = {
  ...stack, paddingBlock: space.rowGap, borderBlockStart: `${nav.borderWidth}px solid ${color.line.border.value}`,
}
export const field = {
  font: 'inherit', minHeight: target.standard, width: '100%', boxSizing: 'border-box' as const,
  padding: space.rowGap, borderRadius: radius.control,
  border: `${nav.borderWidth}px solid ${color.line.control.value}`,
  background: color.surface.card.value, color: color.text.ink.value,
}

export const writingField = {
  ...field, borderRadius: 0, borderInline: 'none', background: 'transparent',
  borderBlockStartColor: color.text.body.value,
  paddingInline: 0, fontSize: tokens.type.scale.sentence.size,
  lineHeight: tokens.type.scale.sentence.lineHeight, resize: 'vertical' as const,
}

export function writtenClock(hours: number, minutes: number) {
  const time = minutes ? `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}` : `${hours % 12 || 12}`
  return `${time} in the ${hours < 12 ? 'morning' : hours < 18 ? 'afternoon' : 'evening'}`
}

export function writtenDate(date: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))
}
