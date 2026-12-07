/**
 * Styles for the board. One readable column in the system typeface. Colour is reserved for
 * meaning: red for what hurts, green for what is done or gone, blue for what is new, recommended,
 * or waiting on the user, and the four-step scale for what undoing costs.
 */
export const BOARD_STYLES = `
:root {
  --plane: #f7f7f5;
  --surface: #ffffff;
  --wash: #f1f1ee;
  --ink: #191919;
  --ink-muted: #5f6368;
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
    --ink-muted: #a1a6ad;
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
  --ink-muted: #a1a6ad;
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
body { margin: 0; background: var(--plane); color: var(--ink); font: 15px/1.45 var(--font); }
main { max-width: 1100px; margin: 0 auto; padding: 36px 20px 80px; display: grid; gap: 36px; }
h1, h2, h3, h4, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
ul, ol { list-style: none; }
h1 { font-size: 32px; line-height: 1.15; letter-spacing: -0.01em; text-wrap: balance; }
h2, .eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
h3 { font-size: 20px; line-height: 1.25; text-wrap: balance; }
small { display: block; font-size: 12.5px; font-weight: 400; color: var(--ink-muted); }
.quiet { color: var(--ink-muted); }
.id { font: 600 12px var(--mono); padding: 2px 6px; border-radius: 5px; background: var(--wash); color: var(--ink-muted); white-space: nowrap; }
.kind { font-size: 11.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink-muted); }
.kind--constraint { color: var(--bad); }
.kind--assumption { color: var(--warn); }
.tag { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; padding: 2px 8px; border-radius: 999px; background: var(--accent); color: var(--surface); white-space: nowrap; }
.tag--alert { background: var(--bad); }
kbd { font: 600 13px var(--mono); padding: 3px 8px; border-radius: 6px; background: var(--accent-wash); color: var(--accent); border: 1px solid var(--accent); white-space: nowrap; }
.mark { flex: none; width: 16px; height: 16px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--surface); }
.mark--bad { background: var(--bad); }
.mark--good { background: var(--good); }
.icon { fill: currentColor; stroke: currentColor; flex: none; }
.option__key { font: 700 13px var(--mono); width: 24px; height: 24px; display: inline-grid; place-items: center; border-radius: 50%; background: var(--ink); color: var(--surface); vertical-align: middle; }

.section { display: grid; gap: 16px; }
.panel { display: grid; gap: 16px; padding: 20px 22px; background: var(--surface); border: 1px solid var(--rule); border-radius: 14px; }
.scroll { overflow-x: auto; }
.legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; font-size: 12.5px; color: var(--ink-muted); }
.legend > span { margin-left: 12px; }
.legend > span:first-child { margin-left: 0; }

/* Masthead and situation. */
.masthead { display: grid; gap: 12px; }
.masthead__statement { max-width: 70ch; font-size: 18px; line-height: 1.4; color: var(--ink-muted); }
.summary { display: flex; flex-wrap: wrap; gap: 8px; font-size: 13.5px; font-weight: 600; }
.summary li { display: flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; background: var(--surface); border: 1px solid var(--rule); }
.situation { display: grid; gap: 16px; }

/* Story strip: who does what, left to right, with the reason written on any step that hurts. */
.stories { display: grid; gap: 12px; }
.story-frame { padding: 16px 18px; border: 1px solid var(--rule); border-radius: 12px; }
.story-frame.is-preferred { padding: 15px 17px; border: 2px solid var(--accent); }
.story { display: grid; gap: 12px; }
.story__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.story__label { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 700; color: var(--ink-muted); }
.story__says { flex-basis: 100%; font-size: 18px; font-weight: 650; line-height: 1.3; }
.steps { display: flex; align-items: stretch; padding-bottom: 2px; overflow-x: auto; }
.step { position: relative; flex: 1 1 0; min-width: 150px; max-width: 250px; display: grid; align-content: start; gap: 4px; padding: 11px 13px 12px; border-radius: 11px; border: 1.5px solid transparent; background: var(--wash); }
.step + .step { margin-left: 34px; }
.step + .step::before { content: ''; position: absolute; left: -31px; top: 50%; width: 25px; height: 2px; background: var(--connector); }
.step + .step::after { content: ''; position: absolute; left: -14px; top: 50%; width: 8px; height: 8px; border-top: 2px solid var(--connector); border-right: 2px solid var(--connector); transform: translateY(-4px) rotate(45deg); }
.step__who { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--ink-muted); }
.step__who svg { flex: none; width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; }
.step__does { font-size: 15px; font-weight: 600; line-height: 1.3; }
.step--outside { background: var(--surface); border: 1.5px dashed var(--connector); }
.step--new { background: var(--accent-wash); border-color: var(--accent); }
.step__new { margin-left: auto; font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--surface); }
.step--hurts { background: var(--bad-wash); border-color: var(--bad); }
.step__hurts { display: flex; align-items: flex-start; gap: 6px; margin-top: 4px; padding-top: 7px; border-top: 1px solid color-mix(in srgb, var(--bad) 35%, transparent); font-size: 13px; line-height: 1.3; }
.story__gone { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13.5px; font-weight: 600; }
.story__gone li { display: flex; align-items: center; gap: 6px; }

/* Measures: how big the problem is, as a number and one mark per unit. */
.measures { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
.measure { display: grid; align-content: start; gap: 8px; padding: 14px 16px; border-radius: 12px; background: var(--wash); }
.measure__value { font-size: 36px; font-weight: 700; line-height: 1; }
.measure__value span { font-size: 17px; font-weight: 600; color: var(--ink-muted); }
.measure__label { font-size: 14px; color: var(--ink-muted); }
.units { display: flex; flex-wrap: wrap; gap: 3px; max-width: 250px; }
.units i { width: 9px; height: 9px; border-radius: 50%; background: var(--connector); }
.units i.is-counted { background: var(--bad); }
.share { height: 8px; max-width: 250px; border-radius: 4px; background: var(--connector); overflow: hidden; }
.share b { display: block; height: 100%; background: var(--bad); }

/* Parts of the problem. */
.parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
.part { display: grid; align-content: start; gap: 6px; padding: 12px 14px; border-radius: 11px; background: var(--wash); }
.part__top { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--ink-muted); }
.part__waiting { margin-left: auto; font-size: 11px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--accent); color: var(--surface); }
.part__title { font-size: 15px; line-height: 1.3; }
.part__slices { font-size: 12px; color: var(--ink-muted); }
.progress { display: flex; gap: 3px; margin-top: 4px; }
.progress__slice { flex: 1 1 0; max-width: 22px; height: 6px; border-radius: 3px; background: var(--connector); }
.progress__slice--merged { background: var(--good); }
.progress__slice--in-review, .progress__slice--in-progress { background: var(--accent); }

/* Scales. Filled segments carry the value, so each reads without colour. */
.meter { display: inline-flex; gap: 2px; vertical-align: middle; }
.meter i { width: 10px; height: 10px; border-radius: 2.5px; border: 1.5px solid currentColor; }
.undo { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; white-space: nowrap; }
.undo .meter { color: var(--undo-color); }
.undo--trivial { --undo-color: var(--undo-trivial); }
.undo--cheap { --undo-color: var(--undo-cheap); }
.undo--costly { --undo-color: var(--undo-costly); }
.undo--irreversible { --undo-color: var(--undo-irreversible); }
.undo--trivial .meter i:nth-child(-n + 1), .undo--cheap .meter i:nth-child(-n + 2),
.undo--costly .meter i:nth-child(-n + 3), .undo--irreversible .meter i { background: currentColor; }
.level { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink-muted); white-space: nowrap; }
.level .meter i { width: 8px; height: 8px; border-radius: 50%; }
.level--low .meter i:nth-child(-n + 1), .level--medium .meter i:nth-child(-n + 2), .level--high .meter i { background: currentColor; }

/* Reversal map: every live decision placed by what undoing it would cost. */
.map { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 14px; padding: 20px 22px; background: var(--surface); border: 1px solid var(--rule); border-radius: 14px; }
.map__column { display: grid; grid-template-rows: auto 1fr; gap: 10px; padding-bottom: 14px; }
.map__head { display: grid; gap: 3px; padding-bottom: 9px; border-bottom: 3px solid var(--undo-color); }
.map__head p { font-size: 12.5px; color: var(--ink-muted); }
.map__column--trivial { --undo-color: var(--undo-trivial); }
.map__column--cheap { --undo-color: var(--undo-cheap); }
.map__column--costly { --undo-color: var(--undo-costly); }
.map__column--irreversible { --undo-color: var(--undo-irreversible); }
.map__chips { display: grid; gap: 6px; align-content: start; }
.chip { display: grid; gap: 3px; padding: 8px 10px; border-radius: 9px; background: var(--wash); font-size: 13.5px; font-weight: 600; line-height: 1.3; }
.chip a { display: grid; gap: 3px; color: inherit; text-decoration: none; }
.chip a:hover, .chip a:focus-visible { text-decoration: underline; }
.chip__lane { font-size: 11.5px; font-weight: 600; color: var(--ink-muted); }
.chip--awaiting-answer { background: var(--accent-wash); box-shadow: inset 0 0 0 2px var(--accent); }
.chip--awaiting-reconfirmation { background: var(--surface); box-shadow: inset 0 0 0 2px var(--accent); }
.chip--awaiting-answer .chip__lane, .chip--awaiting-reconfirmation .chip__lane { color: var(--accent); }
.map__rule { padding-top: 10px; border-top: 1px solid var(--rule); font-size: 12.5px; color: var(--ink-muted); }
.map__rule--user { grid-column: 1 / 3; }
.map__rule--agent { grid-column: 3 / 5; }

/* Decision card: show (stories, samples), compare (matrix, risks), then tell. */
.decision { display: grid; gap: 18px; padding: 22px 24px; background: var(--surface); border: 1px solid var(--rule); border-top: 4px solid var(--accent); border-radius: 14px; scroll-margin-top: 16px; }
.decision--awaiting-reconfirmation { border-top-style: dashed; }
.decision__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.decision__head h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.decision__question { margin-top: -10px; max-width: 70ch; font-size: 16px; color: var(--ink-muted); }
.reconfirm { padding: 12px 14px; border-radius: 10px; background: var(--warn-wash); font-size: 14px; }
.reconfirm ul { list-style: disc; padding-left: 20px; }
.showcase { display: grid; gap: 12px; }
figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 700; }
.samples { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.sample { display: grid; gap: 8px; align-content: start; min-width: 0; padding: 14px 16px; border: 1px solid var(--rule); border-radius: 12px; }
.sample.is-preferred { padding: 13px 15px; border: 2px solid var(--accent); }
.sample__scroll { overflow-x: auto; }
.sample table { width: 100%; border-collapse: collapse; font: 13px var(--mono); }
.sample th, .sample td { padding: 5px 9px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--rule); }
.sample th { font: 600 12px var(--font); color: var(--ink-muted); background: var(--wash); }
.sample__note { font-size: 12.5px; color: var(--ink-muted); }

.decision__compare { display: grid; gap: 20px; }
.matrix__scroll { min-width: 0; overflow-x: auto; }
.matrix { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.matrix th, .matrix td { padding: 9px 12px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.matrix thead th { min-width: 140px; vertical-align: bottom; font-size: 14.5px; }
.matrix tbody th { min-width: 160px; max-width: 220px; font-weight: 600; }
.matrix .is-preferred { background: var(--accent-wash); }
.matrix thead .is-preferred { box-shadow: inset 0 3px 0 var(--accent); }
.matrix__divider th, .matrix__divider td { border-top: 2px solid var(--rule); }
.ball { display: inline-block; width: 18px; height: 18px; border-radius: 50%; border: 2px solid; vertical-align: -4px; }
.ball--strong { color: var(--good); background: currentColor; }
.ball--fair { color: var(--warn); background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.ball--weak { color: var(--bad); }
.ball + small { margin-top: 3px; }

.risks { display: grid; gap: 8px; }
.risks__body { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; }
.risk-grid { flex: none; }
.risk-grid__cell { fill: var(--wash); stroke: var(--surface); stroke-width: 2; }
.risk-grid__cell--2 { fill: color-mix(in srgb, var(--warn) 22%, var(--surface)); }
.risk-grid__cell--3 { fill: color-mix(in srgb, var(--warn) 45%, var(--surface)); }
.risk-grid__cell--4 { fill: color-mix(in srgb, var(--bad) 50%, var(--surface)); }
.risk-grid__axis { font: 11px var(--font); fill: var(--ink-muted); text-anchor: middle; }
.risk-grid__marker circle { fill: var(--ink); }
.risk-grid__marker text { font: 700 11px var(--mono); fill: var(--surface); text-anchor: middle; }
.risks__legend { flex: 1 1 260px; display: grid; gap: 8px; font-size: 14px; }
.risks__marker { font: 700 11px var(--mono); padding: 1px 6px; border-radius: 999px; background: var(--ink); color: var(--surface); }

.hardening { display: grid; gap: 8px; }
.hardening__track { display: flex; align-items: stretch; font-size: 13px; font-weight: 700; }
.hardening__open { flex: 1; padding: 7px 12px; border-radius: 8px 0 0 8px; background: var(--good-wash); }
.hardening__gate { display: flex; align-items: center; gap: 6px; padding: 7px 12px; background: var(--ink); color: var(--surface); white-space: nowrap; }
.hardening__closed { flex: 1; padding: 7px 12px; border-radius: 0 8px 8px 0; background: var(--undo-color); color: var(--surface); }
.hardening__event { font-size: 13.5px; color: var(--ink-muted); }

.recommendation { max-width: 75ch; font-size: 16px; }
.recommendation .level { margin-left: 8px; }
.decision__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding-top: 14px; border-top: 1px solid var(--rule); font-size: 13px; color: var(--ink-muted); }
.facts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
.basis--invalidated s { text-decoration-color: var(--bad); }
.fine-print summary { cursor: pointer; }
.fine-print p { max-width: 65ch; padding-top: 4px; }
.reply { margin-left: auto; font-size: 14px; color: var(--ink-muted); }
.questions { display: grid; gap: 8px; max-width: 75ch; font-size: 16px; }

/* Pointing at one option dims the others wherever they appear on the card. */
.decision:has([data-option='a']:hover) [data-option]:not([data-option='a']),
.decision:has([data-option='b']:hover) [data-option]:not([data-option='b']),
.decision:has([data-option='c']:hover) [data-option]:not([data-option='c']),
.decision:has([data-option='d']:hover) [data-option]:not([data-option='d']) { opacity: 0.35; }
[data-option] { transition: opacity 120ms; }

/* Roadmap: a lane per problem, a card per slice in merge order. */
.roadmap { display: grid; }
.lane { display: grid; gap: 10px; padding: 16px 0; border-top: 1px solid var(--rule); }
.lane:first-child { padding-top: 0; border-top: 0; }
.lane:last-child { padding-bottom: 0; }
.lane__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; font-size: 15px; }
.lane__meta { font-size: 12.5px; color: var(--ink-muted); }
.blocks { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
.block { width: 172px; display: grid; align-content: start; gap: 6px; padding: 10px 11px 11px; border-radius: 11px; border: 1.5px solid transparent; background: var(--wash); }
.block__top { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--ink-muted); }
.block__order, .legend__order { width: 18px; height: 18px; display: inline-grid; place-items: center; border-radius: 50%; background: var(--ink); color: var(--surface); font: 700 10.5px var(--mono); }
.block__top .id { padding: 0; background: none; }
.block__state { margin-left: auto; font-weight: 600; }
.block__title { min-height: 2.5em; font-size: 13.5px; line-height: 1.25; }
.bar, .legend__bar { position: relative; height: 6px; border-radius: 3px; background: var(--connector); }
.legend__bar { width: 28px; background: var(--ink-muted); }
.bar b { position: absolute; inset: 0 auto 0 0; border-radius: 3px; background: var(--ink-muted); }
.bar i { position: absolute; top: -3px; bottom: -3px; width: 1.5px; background: var(--ink); }
.block__facts { display: flex; justify-content: space-between; font-size: 12px; color: var(--ink-muted); }
.block__lock { display: flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; }
.block--merged { background: var(--good-wash); }
.block--merged .bar b { background: var(--good); }
.block--in-review, .block--in-progress { background: var(--surface); border-color: var(--accent); }
.block--in-review .bar b, .block--in-progress .bar b { background: var(--accent); }
.block.is-waiting { background: var(--surface); border: 1.5px dashed var(--connector); }
.block.load--yellow-flag .bar b { background: var(--warn); }
.block.load--red-flag .bar b { background: var(--bad); }
.block.load--yellow-flag .block__lines, .block.load--red-flag .block__lines { font-weight: 700; color: var(--ink); }
.gate { display: grid; align-content: center; }
.gate a { display: grid; justify-items: center; gap: 3px; padding: 0 4px; color: inherit; text-decoration: none; }
.gate i, .legend__gate { width: 20px; height: 20px; border-radius: 4px; border: 2px solid var(--accent); background: var(--accent-wash); transform: rotate(45deg); }
.legend__gate { width: 11px; height: 11px; border-radius: 2px; }
.gate__id { margin-top: 4px; font: 700 11.5px var(--mono); color: var(--accent); }
.gate__note { font-size: 11px; color: var(--ink-muted); }
.checkpoint { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 10px 14px; border-radius: 10px; background: var(--warn-wash); font-size: 13.5px; }

/* Tables. */
.grid-table { width: 100%; border-collapse: collapse; font-size: 13.5px; background: var(--surface); border: 1px solid var(--rule); border-radius: 12px; }
.grid-table th, .grid-table td { padding: 10px 14px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.grid-table tr:last-child > * { border-bottom: 0; }
.grid-table thead th { font-size: 11.5px; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); background: var(--wash); }
.grid-table tbody th { min-width: 180px; font-weight: 600; }
.grid-table ul { display: grid; gap: 4px; }
.context-row--invalidated s { text-decoration-color: var(--bad); }
.lines { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.slice-row--merged { opacity: 0.6; }
.log__row--decided-by-agent th, .log__row--decided-with-user th { border-left: 3px dashed var(--connector); }
.log__row--firm th { border-left: 3px solid var(--ink); }
.log__row--history { opacity: 0.6; }
.legend__edge { width: 0; height: 14px; border-left: 3px dashed var(--connector); }
.legend__edge--firm { border-left: 3px solid var(--ink); }

@media (max-width: 720px) {
  h1 { font-size: 26px; }
  .map { grid-template-columns: 1fr; }
  .map__rule--user, .map__rule--agent { grid-column: 1; }
  .map__rule--user { grid-row: 3; }
  .steps { flex-direction: column; overflow: visible; }
  .step { max-width: none; }
  .step + .step { margin: 26px 0 0; }
  .step + .step::before { left: 22px; top: -22px; width: 2px; height: 18px; }
  .step + .step::after { left: 18px; top: -11px; transform: rotate(135deg); }
}
`;
