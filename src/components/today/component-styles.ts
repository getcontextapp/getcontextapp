import tokens from '../../../docs/handoff/design-tokens.json'

const { color, type } = tokens
export const bodyFont = `${type.body.family}, ${type.body.fallback}`
export const detail = {
  color: color.text.secondary.value, fontSize: type.scale.bodyText.size,
  fontWeight: type.scale.bodyText.weight, lineHeight: type.scale.bodyText.lineHeight,
}
export const outline = `1px solid ${color.line.border.value}`
