/**
 * Styles for the briefing. One readable column in the system typeface, set large and loose: body
 * text at 16px, nothing that carries meaning below 14px, and prose held to a line a reader can
 * follow. Colour is reserved for meaning: red for what hurts, green for what is done or gone,
 * blue for what is new, recommended, or typed as a reply.
 *
 * There are two drawn signals and no others, so a reader learns them once: four squares for what
 * undoing a choice costs, and a full, half, or empty ball for how well an option meets a
 * criterion. Everything else is said in words.
 */
export const BOARD_STYLES = `
:root {
  --plane: #f7f7f5;
  --surface: #ffffff;
  --wash: #f1f1ee;
  --ink: #191919;
  --ink-muted: #4d5156;
  --rule: #e4e4e0;
  --connector: #b9b9b4;
  --accent: #1f6fd6;
  --accent-wash: #e9f1fd;
  --good: #0a8f2a;
  --good-wash: #e7f6ea;
  --warn: #b86e00;
  --warn-wash: #fdf1dc;
  --bad: #d23536;
  --bad-wash: #fdecec;
  --undo-trivial: #0a8f2a;
  --undo-cheap: #5d8a00;
  --undo-costly: #b86e00;
  --undo-irreversible: #d23536;
  --font: system-ui, -apple-system, 'Segoe UI', sans-serif;
  --mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --plane: #0e0f11;
    --surface: #191b1f;
    --wash: #24272c;
    --ink: #efefef;
    --ink-muted: #b6bbc2;
    --rule: #2e3136;
    --connector: #565b63;
    --accent: #5aa2f5;
    --accent-wash: #1a2a40;
    --good: #3fc35a;
    --good-wash: #15301b;
    --warn: #f0a93c;
    --warn-wash: #3a2a10;
    --bad: #f06a6a;
    --bad-wash: #3d1c1c;
    --undo-trivial: #3fc35a;
    --undo-cheap: #a3c94a;
    --undo-costly: #f0a93c;
    --undo-irreversible: #f06a6a;
    color-scheme: dark;
  }
}
:root[data-theme='dark'] {
  --plane: #0e0f11;
  --surface: #191b1f;
  --wash: #24272c;
  --ink: #efefef;
  --ink-muted: #b6bbc2;
  --rule: #2e3136;
  --connector: #565b63;
  --accent: #5aa2f5;
  --accent-wash: #1a2a40;
  --good: #3fc35a;
  --good-wash: #15301b;
  --warn: #f0a93c;
  --warn-wash: #3a2a10;
  --bad: #f06a6a;
  --bad-wash: #3d1c1c;
  --undo-trivial: #3fc35a;
  --undo-cheap: #a3c94a;
  --undo-costly: #f0a93c;
  --undo-irreversible: #f06a6a;
  color-scheme: dark;
}

* { box-sizing: border-box; }
body { margin: 0; background: var(--plane); color: var(--ink); font: 16px/1.55 var(--font); }
main { max-width: 1120px; margin: 0 auto; padding: 44px 24px 96px; display: grid; gap: 64px; }
h1, h2, h3, h4, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
ul, ol { list-style: none; }
a { color: var(--accent); }
h1 { font-size: 36px; line-height: 1.15; letter-spacing: -0.015em; text-wrap: balance; max-width: 22em; }
h2 { font-size: 25px; line-height: 1.25; letter-spacing: -0.005em; text-wrap: balance; max-width: 30em; }
h3 { font-size: 17px; line-height: 1.3; }
.eyebrow { font-size: 13px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
.lead { font-size: 18px; max-width: 62ch; }
.needs { font-size: 18px; font-weight: 600; }
.needs a::after { content: ' \\2193'; }
small { display: block; margin-top: 2px; font-size: 14px; font-weight: 400; color: var(--ink-muted); }
.quiet { font-weight: 400; color: var(--ink-muted); }
.id { font: 500 13px var(--mono); color: var(--ink-muted); white-space: nowrap; }
.kind { font-size: 12.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink-muted); }
.kind--constraint { color: var(--bad); }
.kind--assumption { color: var(--warn); }
.tag { font-size: 12.5px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--accent); white-space: nowrap; }
.tag--alert { color: var(--bad); }
kbd, .option__key { font: 600 14px var(--mono); padding: 3px 9px; border-radius: 6px; background: var(--accent-wash); color: var(--accent); border: 1px solid var(--accent); white-space: nowrap; }
.option__key { display: inline-block; margin-right: 4px; }
.mark { flex: none; font-weight: 800; }
.mark--bad { color: var(--bad); }
.mark--good { color: var(--good); }
.icon { fill: currentColor; stroke: currentColor; flex: none; }

.section { display: grid; gap: 20px; }
.panel { display: grid; gap: 28px; padding: 28px; background: var(--surface); border: 1px solid var(--rule); border-radius: 16px; }
.divided { padding-top: 28px; border-top: 1px solid var(--rule); }
.scroll { overflow-x: auto; }

/* Folds: a line that says what is inside, and opens on request. */
.fold { border: 1px solid var(--rule); border-radius: 12px; background: var(--surface); }
.fold > summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 18px; font-weight: 600; cursor: pointer; list-style: none; }
.fold > summary::-webkit-details-marker { display: none; }
.fold > summary:hover { color: var(--accent); }
/* One way to open things: a chevron at the right of any line that opens. */
.fold > summary::after, summary.ask__row::after { content: ''; flex: none; width: 9px; height: 9px; margin: 0 6px 4px; border-right: 2px solid var(--ink-muted); border-bottom: 2px solid var(--ink-muted); transform: rotate(45deg); transition: transform 120ms; }
.fold[open] > summary::after, details[open] > summary.ask__row::after { margin: 4px 6px 0; transform: rotate(225deg); }
.fold[open] > summary { border-bottom: 1px solid var(--rule); }
.fold > :not(summary) { margin: 20px 18px; }
.fold > .scroll, .fold > .taken { margin: 0; }
.fold .grid-table, .fold > .taken { border: 0; border-radius: 0; }
.fold > .fold { margin: 0; border-width: 1px 0 0; border-radius: 0; }
.fold--caveat { border-color: transparent; border-left: 4px solid var(--warn); border-radius: 0 12px 12px 0; background: var(--warn-wash); }
.fold--caveat > summary, .panel + .fold > summary { font-weight: 400; }
.fold--caveat[open] > summary { border-bottom-color: color-mix(in srgb, var(--warn) 30%, transparent); }
.assumptions { display: grid; gap: 14px; }
.assumptions li { display: grid; gap: 2px; }
.assumptions span { font-size: 15px; }

/* Story strip: who does what, left to right, with the reason written on any step that hurts. */
.stories { display: grid; gap: 14px; }
.story-frame { padding: 20px; border: 1px solid var(--rule); border-radius: 12px; }
.story-frame.is-preferred { padding: 19px; border: 2px solid var(--accent); }
.story { display: grid; gap: 16px; }
.story__head { display: grid; gap: 4px; }
.story__label { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; }
.story__label--stage { font-size: 14px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-muted); }
.story__says { font-size: 22px; font-weight: 650; line-height: 1.3; text-wrap: balance; }
.steps { display: flex; align-items: stretch; padding-bottom: 2px; overflow-x: auto; }
.step { position: relative; flex: 1 1 0; min-width: 132px; max-width: 260px; display: grid; align-content: start; gap: 6px; padding: 14px 16px 16px; border-radius: 12px; border: 1.5px solid transparent; background: var(--wash); }
.step + .step { margin-left: 32px; }
.step + .step::before { content: ''; position: absolute; left: -28px; top: 50%; width: 22px; height: 2px; background: var(--connector); }
.step + .step::after { content: ''; position: absolute; left: -15px; top: 50%; width: 8px; height: 8px; border-top: 2px solid var(--connector); border-right: 2px solid var(--connector); transform: translateY(-4px) rotate(45deg); }
.step__who { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; color: var(--ink-muted); }
.step__who svg { flex: none; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; }
.step__does { font-size: 16.5px; font-weight: 600; line-height: 1.3; }
.step--outside { background: var(--surface); border: 1.5px dashed var(--connector); }
.step--new { background: var(--accent-wash); border-color: var(--accent); }
.step__new { margin-left: auto; font-size: 12.5px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--accent); }
.step--hurts { background: var(--bad-wash); border-color: var(--bad); }
.step__hurts { display: flex; align-items: baseline; gap: 6px; margin-top: 4px; padding-top: 8px; border-top: 1px solid color-mix(in srgb, var(--bad) 35%, transparent); font-size: 14.5px; line-height: 1.35; }
.story__ended { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 8px; font-size: 16px; font-weight: 600; }
.story__pain + .story__pain::before { content: '\\00b7'; margin-right: 8px; color: var(--ink-muted); }

/* Measures: how big the problem is, as a number and one mark per unit. */
.measures { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.measure { display: grid; align-content: start; gap: 10px; padding: 18px 20px; border-radius: 12px; background: var(--wash); }
.measure__value { font-size: 40px; font-weight: 700; line-height: 1; }
.measure__value span { font-size: 18px; font-weight: 600; color: var(--ink-muted); }
.measure__label { font-size: 15.5px; }
.units { display: flex; flex-wrap: wrap; gap: 3px; max-width: 250px; }
.units i { width: 9px; height: 9px; border-radius: 50%; background: var(--connector); }
.units i.is-counted { background: var(--bad); }
.share { height: 8px; max-width: 250px; border-radius: 4px; background: var(--connector); overflow: hidden; }
.share b { display: block; height: 100%; background: var(--bad); }

/* The problem in depth. */
.depth { display: grid; gap: 24px; }
.parts { display: grid; gap: 10px; }
.parts > h3 { margin-bottom: 4px; }
.parts > .fold > summary { font-weight: 600; }
.terms { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; }
.terms h3 { margin-bottom: 8px; }
.terms ul { display: grid; gap: 8px; font-size: 15px; }

/* What undoing a choice costs: the more squares filled, the harder. */
.meter { display: inline-flex; gap: 3px; vertical-align: middle; }
.meter i { width: 11px; height: 11px; border-radius: 2.5px; border: 1.5px solid currentColor; }
.undo { display: inline-flex; align-items: center; gap: 8px; font-size: 14.5px; font-weight: 700; white-space: nowrap; }
.undo .meter { color: var(--undo-color); }
.undo--trivial { --undo-color: var(--undo-trivial); }
.undo--cheap { --undo-color: var(--undo-cheap); }
.undo--costly { --undo-color: var(--undo-costly); }
.undo--irreversible { --undo-color: var(--undo-irreversible); }
.undo--trivial .meter i:nth-child(-n + 1), .undo--cheap .meter i:nth-child(-n + 2),
.undo--costly .meter i:nth-child(-n + 3), .undo--irreversible .meter i { background: currentColor; }

/* Asks: one row each, opening to the reasoning behind it. */
.asks { display: grid; background: var(--surface); border: 1px solid var(--rule); border-radius: 16px; overflow: hidden; }
.ask { border-top: 1px solid var(--rule); scroll-margin-top: 16px; }
.ask:first-child { border-top: 0; }
.ask__row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; padding: 20px 24px; list-style: none; }
.ask__row::-webkit-details-marker { display: none; }
summary.ask__row { cursor: pointer; }
summary.ask__row:hover { background: var(--wash); }
details[open] > summary.ask__row { background: var(--accent-wash); }
.ask__number { flex: none; width: 28px; font-size: 26px; font-weight: 700; line-height: 1; color: var(--accent); }
.ask__what { flex: 1 1 340px; display: grid; gap: 2px; }
.ask__what strong { font-size: 18.5px; line-height: 1.3; }
.ask__what span { font-size: 15.5px; }
.ask__detail { display: grid; gap: 24px; padding: 28px 24px 32px; border-top: 1px solid var(--rule); }
.reply-for-all { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; font-size: 17px; font-weight: 600; }

.decision { display: grid; gap: 28px; scroll-margin-top: 16px; }
.fold__body { display: grid; gap: 24px; }
.reconfirm { padding: 14px 18px; border-radius: 12px; background: var(--warn-wash); }
.reconfirm ul { list-style: disc; padding-left: 22px; }
.options { display: grid; gap: 10px; margin-top: 10px; }
.options li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.options span:last-child { flex-basis: 100%; padding-left: 38px; }
.recommendation { display: grid; gap: 6px; padding: 18px 20px; border-radius: 12px; background: var(--accent-wash); border-left: 4px solid var(--accent); }
.recommendation__lead { font-size: 13px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--accent); }
.recommendation__choice { font-size: 21px; font-weight: 700; }
.recommendation__why { max-width: 66ch; }
.showcase { display: grid; gap: 14px; }
figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; }
.samples { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
.sample { display: grid; gap: 10px; align-content: start; min-width: 0; padding: 16px; border: 1px solid var(--rule); border-radius: 12px; }
.sample.is-preferred { padding: 15px; border: 2px solid var(--accent); }
.sample__scroll { overflow-x: auto; }
.sample table { width: 100%; border-collapse: collapse; font: 13.5px var(--mono); }
.sample th, .sample td { padding: 6px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--rule); }
.sample th { font: 600 13px var(--font); color: var(--ink-muted); background: var(--wash); }
.sample__note { font-size: 14.5px; }

/* How the options compare: a full, half, or empty ball per criterion. */
.matrix__scroll { min-width: 0; overflow-x: auto; }
.matrix, .risks { width: 100%; border-collapse: collapse; font-size: 15px; }
.matrix th, .matrix td, .risks th, .risks td { padding: 12px 14px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.matrix thead th { min-width: 150px; vertical-align: bottom; font-size: 16px; }
.matrix tbody th { min-width: 170px; max-width: 230px; font-weight: 600; }
.matrix .is-preferred { background: var(--accent-wash); }
.matrix thead .is-preferred { box-shadow: inset 0 3px 0 var(--accent); }
.matrix__divider th, .matrix__divider td { border-top: 2px solid var(--rule); }
.ball { display: inline-block; width: 20px; height: 20px; border-radius: 50%; border: 2px solid; vertical-align: -4px; }
.ball--strong { color: var(--good); background: currentColor; }
.ball--fair { color: var(--warn); background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.ball--weak { color: var(--bad); }
.ball + small { margin-top: 4px; }
.matrix__scroll .legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding-top: 12px; font-size: 14px; color: var(--ink-muted); }
.matrix__scroll .legend .ball { width: 13px; height: 13px; margin-left: 12px; vertical-align: -1px; }
.matrix__scroll .legend .ball:first-child { margin-left: 0; }
.risks thead th { font-size: 12.5px; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); }
.risks tbody th { font-weight: 600; }

.hardening { display: grid; gap: 10px; }
.hardening__track { display: flex; align-items: stretch; font-size: 14.5px; font-weight: 700; }
.hardening__open { flex: 1; padding: 9px 14px; border-radius: 8px 0 0 8px; background: var(--good-wash); }
.hardening__gate { display: flex; align-items: center; gap: 6px; padding: 9px 14px; background: var(--ink); color: var(--surface); white-space: nowrap; }
.hardening__closed { flex: 1; padding: 9px 14px; border-radius: 0 8px 8px 0; background: var(--undo-color); color: var(--surface); }
.hardening__event { font-size: 15px; }

.facts { display: grid; gap: 8px; font-size: 15px; max-width: 80ch; }
.basis--invalidated s { text-decoration-color: var(--bad); }
.reply { font-size: 17px; font-weight: 600; }

/* Pointing at one option dims the others wherever they appear on the card. */
.decision:has([data-option='a']:hover) [data-option]:not([data-option='a']),
.decision:has([data-option='b']:hover) [data-option]:not([data-option='b']),
.decision:has([data-option='c']:hover) [data-option]:not([data-option='c']),
.decision:has([data-option='d']:hover) [data-option]:not([data-option='d']) { opacity: 0.35; }
[data-option] { transition: opacity 120ms; }

/* Plan: sizes against the review budget, then the pull requests in order. */
.next-steps { display: grid; gap: 8px; padding-left: 24px; list-style: decimal; font-size: 18px; max-width: 70ch; }
.size-chart { display: grid; gap: 18px; }
.size-chart figcaption { justify-content: space-between; font-size: 16px; }
.size-chart figcaption .quiet { font-size: 15px; }
.size-chart__plot { position: relative; height: 200px; padding: 0 0 24px; }
.size-chart__flag { position: absolute; left: 0; right: 0; margin-bottom: 24px; border-bottom: 1.5px dashed var(--connector); font-size: 13.5px; color: var(--ink-muted); text-align: right; }
.size-chart__bars { position: relative; display: flex; align-items: stretch; gap: 5px; height: 100%; }
.size-bar { position: relative; flex: 1 1 0; max-width: 48px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
.size-bar i { width: 100%; border-radius: 4px 4px 0 0; background: var(--connector); }
.size-bar__lines { font-size: 12px; font-weight: 600; color: var(--ink-muted); }
.size-bar__order { position: absolute; bottom: -22px; font: 600 12px var(--mono); color: var(--ink-muted); }
.size-bar--built i { background: var(--ink-muted); }
.size-bar--waiting i { background: var(--accent-wash); box-shadow: inset 0 0 0 1.5px var(--accent); }
.size-bar--merged i { background: var(--good); }
.size-bar--in-review i, .size-bar--in-progress i { background: var(--accent); }
.size-bar.load--yellow-flag .size-bar__lines { color: var(--warn); font-size: 13px; font-weight: 800; }
.size-bar.load--red-flag .size-bar__lines { color: var(--bad); font-size: 13px; font-weight: 800; }
.size-chart .legend { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 14.5px; }
.size-chart .legend span { display: inline-flex; align-items: center; gap: 7px; }
.legend__state { display: inline-block; width: 13px; height: 13px; }
.legend__state i { display: block; width: 100%; height: 100%; border-radius: 3px; }
.checkpoint { padding: 14px 18px; border-left: 4px solid var(--warn); border-radius: 0 12px 12px 0; background: var(--warn-wash); }
.plan-row.is-waiting th, .plan-row--planned th { font-weight: 500; }
.plan-row--merged { opacity: 0.6; }

/* Decisions taken: one line each. */
.taken { display: grid; }
.taken__line { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.2fr) 190px 100px; align-items: center; gap: 4px 18px; padding: 12px 18px; border-top: 1px solid var(--rule); border-left: 3px dashed var(--connector); font-size: 15px; }
.taken__line:first-child { border-top: 0; }
.taken__line--firm { border-left: 3px solid var(--ink); }
.taken__title, .taken__by { color: var(--ink-muted); }

/* Tables. */
.grid-table { width: 100%; border-collapse: collapse; font-size: 15px; background: var(--surface); border: 1px solid var(--rule); }
.grid-table th, .grid-table td { padding: 12px 16px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.grid-table tr:last-child > * { border-bottom: 0; }
.grid-table thead th { font-size: 12.5px; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); background: var(--wash); }
.grid-table tbody th { min-width: 200px; font-weight: 600; }
.grid-table ul { display: grid; gap: 6px; }
.context-row--invalidated s { text-decoration-color: var(--bad); }
.lines { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lines--yellow-flag { color: var(--warn); }
.lines--red-flag { color: var(--bad); }
.log__row--decided-by-agent th, .log__row--decided-with-user th { border-left: 3px dashed var(--connector); }
.log__row--firm th { border-left: 3px solid var(--ink); }

@media (max-width: 720px) {
  main { padding: 28px 16px 72px; gap: 48px; }
  h1 { font-size: 28px; }
  h2 { font-size: 22px; }
  .panel { padding: 20px; }
  .story__says { font-size: 19px; }
  .steps { flex-direction: column; overflow: visible; }
  .step { max-width: none; }
  .step + .step { margin: 28px 0 0; }
  .step + .step::before { left: 22px; top: -24px; width: 2px; height: 20px; }
  .step + .step::after { left: 18px; top: -12px; transform: rotate(135deg); }
  .ask__row { padding: 16px; }
  .ask__detail { padding: 20px 16px 24px; }
  .size-bar__lines { display: none; }
  .taken__line { grid-template-columns: 1fr; }
}
`;
