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
main { max-width: 1100px; margin: 0 auto; padding: 36px 20px 80px; display: grid; gap: 44px; }
h1, h2, h3, h4, p, ul, ol, dl, dd, figure { margin: 0; padding: 0; }
ul, ol { list-style: none; }
a { color: var(--accent); }
h1 { font-size: 32px; line-height: 1.15; letter-spacing: -0.01em; text-wrap: balance; }
h2, .eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
h3 { font-size: 19px; line-height: 1.3; text-wrap: balance; }
.headline { font-size: 24px; line-height: 1.25; max-width: 32em; }
small { display: block; font-size: 12.5px; font-weight: 400; color: var(--ink-muted); }
.quiet { font-weight: 400; color: var(--ink-muted); }
.id { font: 500 11.5px var(--mono); color: var(--ink-muted); white-space: nowrap; }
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
.order { font: 700 11.5px var(--mono); min-width: 22px; height: 22px; padding: 0 5px; display: inline-grid; place-items: center; border-radius: 999px; background: var(--ink); color: var(--surface); }

.section { display: grid; gap: 16px; }
.panel { display: grid; gap: 18px; padding: 22px 24px; background: var(--surface); border: 1px solid var(--rule); border-radius: 14px; }
.scroll { overflow-x: auto; }
.fold { border: 1px solid var(--rule); border-radius: 12px; background: var(--surface); }
.fold > summary { padding: 12px 16px; font-weight: 600; cursor: pointer; }
.fold[open] > summary { border-bottom: 1px solid var(--rule); }
.fold > :not(summary) { padding: 14px 16px; }
.fold .grid-table { border: 0; }
.fold > .scroll { padding: 0; }
.fold > .taken { padding: 0; border: 0; border-radius: 0; }

/* Masthead: the answer first. */
.masthead { display: grid; gap: 18px; }
.brief { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
.brief__box { display: grid; align-content: start; gap: 8px; padding: 18px 20px; border-radius: 14px; background: var(--surface); border: 1px solid var(--rule); }
.brief__box p, .brief__box li { font-size: 17px; font-weight: 600; line-height: 1.35; }
.brief__box--asks { background: var(--accent-wash); border-color: var(--accent); }
.brief__box--asks ol { display: grid; gap: 6px; list-style: decimal; padding-left: 22px; }
.brief__box--asks a { color: var(--ink); text-decoration-color: var(--accent); }
.stages { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 8px; }
.stage { display: grid; gap: 2px; padding: 10px 14px 10px 12px; border-left: 4px solid var(--connector); font-size: 13.5px; color: var(--ink-muted); }
.stage strong { font-size: 14.5px; color: var(--ink); }
.stage--done { border-color: var(--good); }
.stage--under-way { border-color: var(--ink); }
.stage--needs-you { border-color: var(--accent); background: var(--accent-wash); color: var(--ink); }

/* Story strip: who does what, left to right, with the reason written on any step that hurts. */
.stories { display: grid; gap: 12px; }
.story-frame { padding: 16px 18px; border: 1px solid var(--rule); border-radius: 12px; }
.story-frame.is-preferred { padding: 15px 17px; border: 2px solid var(--accent); }
.story { display: grid; gap: 12px; }
.story__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.story__label { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 700; color: var(--ink-muted); }
.story__says { flex-basis: 100%; font-size: 19px; font-weight: 650; line-height: 1.3; }
.steps { display: flex; align-items: stretch; padding-bottom: 2px; overflow-x: auto; }
.step { position: relative; flex: 1 1 0; min-width: 132px; max-width: 250px; display: grid; align-content: start; gap: 4px; padding: 11px 13px 12px; border-radius: 11px; border: 1.5px solid transparent; background: var(--wash); }
.step + .step { margin-left: 30px; }
.step + .step::before { content: ''; position: absolute; left: -27px; top: 50%; width: 21px; height: 2px; background: var(--connector); }
.step + .step::after { content: ''; position: absolute; left: -14px; top: 50%; width: 8px; height: 8px; border-top: 2px solid var(--connector); border-right: 2px solid var(--connector); transform: translateY(-4px) rotate(45deg); }
.step__who { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--ink-muted); }
.step__who svg { flex: none; width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; }
.step__does { font-size: 15px; font-weight: 600; line-height: 1.3; }
.step--outside { background: var(--surface); border: 1.5px dashed var(--connector); }
.step--new { background: var(--accent-wash); border-color: var(--accent); }
.step__new { margin-left: auto; font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--surface); }
.step--hurts { background: var(--bad-wash); border-color: var(--bad); }
.step__hurts { display: flex; align-items: flex-start; gap: 6px; margin-top: 4px; padding-top: 7px; border-top: 1px solid color-mix(in srgb, var(--bad) 35%, transparent); font-size: 13px; line-height: 1.3; }
.story__ended { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 14px; font-weight: 600; }
.story__ended li { display: flex; align-items: center; gap: 6px; }
.divided { padding-top: 18px; border-top: 1px solid var(--rule); }
.terms { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; }
.terms h3 { margin-bottom: 6px; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
.terms ul { display: grid; gap: 6px; font-size: 14px; }
.caveat { padding: 10px 14px; border-left: 4px solid var(--warn); border-radius: 0 10px 10px 0; background: var(--warn-wash); font-size: 14.5px; }
.caveat a { margin-left: 6px; white-space: nowrap; }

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

/* Parts of the problem, and what is not yet proven. */
.parts { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.part { display: grid; grid-template-rows: auto 1fr auto; gap: 6px; padding: 14px 16px; border-radius: 11px; background: var(--wash); }
.part__title { font-size: 15.5px; line-height: 1.3; }
.part__statement { font-size: 13.5px; color: var(--ink-muted); }
.part__foot { margin-top: 4px; font-size: 12.5px; color: var(--ink-muted); }
.progress { display: inline-flex; gap: 3px; }
.progress__slice { width: 12px; height: 6px; border-radius: 3px; background: var(--connector); }
.progress__slice--merged { background: var(--good); }
.progress__slice--in-review, .progress__slice--in-progress { background: var(--accent); }
.assumptions { display: grid; gap: 14px; }
.assumptions li { display: grid; gap: 4px; padding-left: 14px; border-left: 3px solid var(--warn); }
.assumptions li > p:first-child { font-size: 15.5px; font-weight: 600; }
.assumption__check { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; font-size: 13px; color: var(--ink-muted); }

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

/* Asks: one numbered row each, then each decision in the depth its stakes deserve. */
.asks { display: grid; background: var(--surface); border: 1px solid var(--rule); border-radius: 14px; }
.ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding: 14px 18px; border-top: 1px solid var(--rule); scroll-margin-top: 16px; }
.ask:first-child { border-top: 0; }
.ask__number { font: 700 14px var(--mono); width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; background: var(--accent); color: var(--surface); }
.ask__what { flex: 1 1 320px; display: grid; gap: 2px; }
.ask__what strong { font-size: 16px; }
.ask__what span { font-size: 13.5px; color: var(--ink-muted); }
.ask__jump { font-size: 13.5px; font-weight: 600; white-space: nowrap; }

.decision { display: grid; gap: 20px; padding: 24px; background: var(--surface); border: 1px solid var(--rule); border-top: 4px solid var(--accent); border-radius: 14px; scroll-margin-top: 16px; }
.decision--awaiting-reconfirmation { border-top-style: dashed; }
.decision__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.decision__head h3 { font-size: 22px; }
.decision__question { margin-top: -12px; max-width: 70ch; font-size: 16px; color: var(--ink-muted); }
.fold__body { display: grid; gap: 20px; }
.matrix__scroll .legend { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding-top: 10px; font-size: 12.5px; color: var(--ink-muted); }
.matrix__scroll .legend .ball { width: 12px; height: 12px; margin-left: 10px; vertical-align: -1px; }
.matrix__scroll .legend .ball:first-child { margin-left: 0; }
.reconfirm { padding: 12px 14px; border-radius: 10px; background: var(--warn-wash); font-size: 14px; }
.reconfirm ul { list-style: disc; padding-left: 20px; }
.recommendation { display: grid; gap: 4px; padding: 14px 16px; border-radius: 12px; background: var(--accent-wash); border-left: 4px solid var(--accent); }
.recommendation__lead { font-size: 12px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--accent); }
.recommendation__choice { display: flex; align-items: center; gap: 8px; font-size: 19px; font-weight: 700; }
.recommendation__why { max-width: 75ch; font-size: 15.5px; }
.recommendation__why .level { margin-left: 8px; }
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

.matrix__scroll { min-width: 0; overflow-x: auto; }
.matrix, .risks { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.matrix th, .matrix td, .risks th, .risks td { padding: 9px 12px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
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
.risks thead th { font-size: 11.5px; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); }
.risks tbody th { font-weight: 600; }
.risks .option__key { margin-right: 6px; }

.hardening { display: grid; gap: 8px; }
.hardening__track { display: flex; align-items: stretch; font-size: 13px; font-weight: 700; }
.hardening__open { flex: 1; padding: 7px 12px; border-radius: 8px 0 0 8px; background: var(--good-wash); }
.hardening__gate { display: flex; align-items: center; gap: 6px; padding: 7px 12px; background: var(--ink); color: var(--surface); white-space: nowrap; }
.hardening__closed { flex: 1; padding: 7px 12px; border-radius: 0 8px 8px 0; background: var(--undo-color); color: var(--surface); }
.hardening__event { font-size: 13.5px; color: var(--ink-muted); }

.decision__foot { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid var(--rule); }
.facts { display: grid; gap: 4px; font-size: 13px; color: var(--ink-muted); }
.basis--invalidated s { text-decoration-color: var(--bad); }
.reply { font-size: 15px; font-weight: 600; }

/* Pointing at one option dims the others wherever they appear on the card. */
.decision:has([data-option='a']:hover) [data-option]:not([data-option='a']),
.decision:has([data-option='b']:hover) [data-option]:not([data-option='b']),
.decision:has([data-option='c']:hover) [data-option]:not([data-option='c']),
.decision:has([data-option='d']:hover) [data-option]:not([data-option='d']) { opacity: 0.35; }
[data-option] { transition: opacity 120ms; }

/* Plan: what happens next, sizes against the review budget, then the pull requests in order. */
.next-steps { display: grid; gap: 6px; padding-left: 24px; list-style: decimal; font-size: 16px; }
.size-chart { display: grid; gap: 14px; }
.size-chart figcaption { justify-content: space-between; font-size: 15px; }
.size-chart__plot { position: relative; height: 190px; padding: 0 0 22px; }
.size-chart__flag { position: absolute; left: 0; right: 0; margin-bottom: 22px; border-bottom: 1.5px dashed var(--connector); font-size: 11.5px; color: var(--ink-muted); text-align: right; }
.size-chart__bars { position: relative; display: flex; align-items: stretch; gap: 4px; height: 100%; }
.size-bar { position: relative; flex: 1 1 0; max-width: 44px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
.size-bar i { width: 100%; border-radius: 4px 4px 0 0; background: var(--connector); }
.size-bar__lines { font-size: 10.5px; font-weight: 600; color: var(--ink-muted); }
.size-bar__order { position: absolute; bottom: -20px; font: 600 11px var(--mono); color: var(--ink-muted); }
.size-bar--built i { background: var(--ink-muted); }
.size-bar--waiting i { background: var(--accent-wash); box-shadow: inset 0 0 0 1.5px var(--accent); }
.size-bar--merged i { background: var(--good); }
.size-bar--in-review i, .size-bar--in-progress i { background: var(--accent); }
.size-bar.load--yellow-flag i { background: var(--warn); }
.size-bar.load--red-flag i { background: var(--bad); }
.size-bar.load--yellow-flag .size-bar__lines, .size-bar.load--red-flag .size-bar__lines { color: var(--ink); font-weight: 700; }
.size-chart .legend { display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 12.5px; color: var(--ink-muted); }
.size-chart .legend span { display: inline-flex; align-items: center; gap: 6px; }
.legend__state { display: inline-block; width: 12px; height: 12px; }
.legend__state i { display: block; width: 100%; height: 100%; border-radius: 3px; }
.checkpoint { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 10px 14px; border-radius: 10px; background: var(--warn-wash); font-size: 13.5px; }
.plan-row.is-waiting th, .plan-row--planned th { font-weight: 500; }
.plan-row--merged { opacity: 0.6; }

/* Decisions taken: one line each. */
.taken { display: grid; background: var(--surface); border: 1px solid var(--rule); border-radius: 14px; }
.taken__line { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.2fr) 170px 90px; align-items: center; gap: 4px 16px; padding: 10px 18px; border-top: 1px solid var(--rule); border-left: 3px dashed var(--connector); font-size: 14px; }
.taken__line:first-child { border-top: 0; }
.taken__line--firm { border-left: 3px solid var(--ink); }
.taken__title, .taken__by { color: var(--ink-muted); }

/* Tables. */
.grid-table { width: 100%; border-collapse: collapse; font-size: 13.5px; background: var(--surface); border: 1px solid var(--rule); }
.grid-table th, .grid-table td { padding: 10px 14px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.grid-table tr:last-child > * { border-bottom: 0; }
.grid-table thead th { font-size: 11.5px; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); background: var(--wash); }
.grid-table tbody th { min-width: 200px; font-weight: 600; }
.grid-table ul { display: grid; gap: 4px; }
.context-row--invalidated s { text-decoration-color: var(--bad); }
.lines { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lines--yellow-flag { color: var(--warn); }
.lines--red-flag { color: var(--bad); }
.log__row--decided-by-agent th, .log__row--decided-with-user th { border-left: 3px dashed var(--connector); }
.log__row--firm th { border-left: 3px solid var(--ink); }

@media (max-width: 720px) {
  h1 { font-size: 26px; }
  .headline { font-size: 21px; }
  .steps { flex-direction: column; overflow: visible; }
  .step { max-width: none; }
  .step + .step { margin: 26px 0 0; }
  .step + .step::before { left: 22px; top: -22px; width: 2px; height: 18px; }
  .step + .step::after { left: 18px; top: -11px; transform: rotate(135deg); }
  .size-bar__lines { display: none; }
  .taken__line { grid-template-columns: 1fr; }
}
`;
