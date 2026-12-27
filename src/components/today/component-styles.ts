import designTokens from '../../../docs/handoff/design-tokens.json'

const { card, type } = designTokens

export const bodyFont = `${type.body.family}, ${type.body.fallback}`
export const detail = { color: card.type.detail.color, fontSize: card.type.detail.size, fontWeight: card.type.detail.weight, lineHeight: card.type.detail.lineHeight }
