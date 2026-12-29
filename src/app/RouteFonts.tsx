import tokens from '../../docs/handoff/design-tokens.json'

export function RouteFonts() {
  return <link rel="stylesheet" href={tokens.type.webfont} />
}
