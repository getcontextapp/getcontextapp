# Standalone boards

Every board as a self-contained HTML file. Open one in a browser and it renders
at its design width with no runtime, no build step and no missing dependency.

These are generated from `../boards/*.dc.html` by stripping the `<x-dc>` wrapper
that needed a `support.js` runtime which was never exported. Nothing else is
changed: the markup, the inline styles and the SVG icons are exactly as designed.

`E*` are the 66 app screens, at 390px. `W*` are the 8 site pages.

**These are the source for the app screens.** Open the file for a screen before
building it and port what is there, the way the landing site was ported from
`../landing-site/`. Do not rebuild a screen from a description, a token table or
a summary of what it contains.

Values still come from `design-tokens.json` where the two disagree on a colour
or a size, with one exception already settled: the public marketing routes keep
the typeface and palette of `../landing-site/`.
