/**
 * Styles for the board. Layout idea: one readable column; the reversal scale (green to red, one
 * to four filled segments) is the only loud colour, so the eye goes to what is hardest to undo.
 */
export const BOARD_STYLES = `
:root {
  --paper: #f3f4f6;
  --surface: #ffffff;
  --ink: #1a1e26;
  --ink-muted: #586173;
  --rule: #d5dae2;
  --connector: #aeb4bf;
  --accent: #2743c4;
  --accent-wash: #e8ecfd;
  --undo-trivial: #2c8a66;
  --undo-cheap: #6f9426;
  --undo-costly: #c3740d;
  --undo-irreversible: #c0342a;
  --added: #2743c4;
  --added-wash: #e8ecfd;
  --pain: #c0342a;
  --pain-wash: #fbe9e7;
  --good: #2c8a66;
  --mixed: #c3740d;
  --poor: #c0342a;
  --font-body: Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --paper: #13161b;
    --surface: #1c2028;
    --ink: #e7e9ee;
    --ink-muted: #9ba4b4;
    --rule: #2f3541;
    --connector: #5a6272;
    --accent: #93a5ff;
    --accent-wash: #232b4d;
    --undo-trivial: #56c79b;
    --undo-cheap: #a6cc52;
    --undo-costly: #f0a441;
    --undo-irreversible: #f2685c;
    --added: #93a5ff;
    --added-wash: #232b4d;
    --pain: #f2685c;
    --pain-wash: #40211e;
    --good: #56c79b;
    --mixed: #f0a441;
    --poor: #f2685c;
    color-scheme: dark;
  }
}
:root[data-theme='dark'] {
  --paper: #13161b;
  --surface: #1c2028;
  --ink: #e7e9ee;
  --ink-muted: #9ba4b4;
  --rule: #2f3541;
  --connector: #5a6272;
  --accent: #93a5ff;
  --accent-wash: #232b4d;
  --undo-trivial: #56c79b;
  --undo-cheap: #a6cc52;
  --undo-costly: #f0a441;
  --undo-irreversible: #f2685c;
  --added: #93a5ff;
  --added-wash: #232b4d;
  --pain: #f2685c;
  --pain-wash: #40211e;
  --good: #56c79b;
  --mixed: #f0a441;
  --poor: #f2685c;
  color-scheme: dark;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font: 15px/1.5 var(--font-body);
}
main { max-width: 1120px; margin: 0 auto; padding: 32px 20px 64px; display: grid; gap: 40px; }
h1, h2, h3, h4, p, ul, dl, dd { margin: 0; }
ul { padding: 0; list-style: none; }
h1 { font-size: 30px; line-height: 1.15; text-wrap: balance; }
h2 { font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
h3 { font-size: 18px; line-height: 1.3; }
h4 { font-size: 15px; }
.eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink-muted); }
.quiet { color: var(--ink-muted); }
.id { font: 600 0.85em var(--font-mono); color: var(--accent); white-space: nowrap; }
.kind { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); }
.tag {
  font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 999px;
  background: var(--accent); color: var(--surface); white-space: nowrap;
}
.tag--alert { background: var(--undo-irreversible); }
kbd {
  font: 600 13px var(--font-mono); padding: 2px 6px; border-radius: 4px;
  background: var(--accent-wash); color: var(--accent); border: 1px solid var(--accent);
}

.masthead { display: grid; gap: 10px; }
.masthead__statement { max-width: 65ch; font-size: 17px; }
.summary { display: flex; flex-wrap: wrap; gap: 6px 10px; font-size: 13px; }
.summary li { padding: 3px 10px; border: 1px solid var(--rule); border-radius: 999px; background: var(--surface); }

.section { display: grid; gap: 16px; }
.situation { display: grid; gap: 16px; }

/* Meters: filled segments carry the value, so it reads without colour. */
.meter { display: inline-flex; gap: 2px; vertical-align: middle; }
.meter i { width: 9px; height: 9px; border-radius: 2px; border: 1.5px solid currentColor; }
.undo { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.undo--trivial { color: var(--undo-trivial); }
.undo--cheap { color: var(--undo-cheap); }
.undo--costly { color: var(--undo-costly); }
.undo--irreversible { color: var(--undo-irreversible); }
.undo--trivial .meter i:nth-child(-n + 1),
.undo--cheap .meter i:nth-child(-n + 2),
.undo--costly .meter i:nth-child(-n + 3),
.undo--irreversible .meter i { background: currentColor; }
.level { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ink-muted); white-space: nowrap; }
.level .meter i { width: 7px; height: 7px; border-radius: 50%; }
.level--low .meter i:nth-child(-n + 1),
.level--medium .meter i:nth-child(-n + 2),
.level--high .meter i { background: currentColor; }

/* Reversal map: four columns from cannot-be-undone to trivial. */
.map {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 12px;
  padding: 16px; background: var(--surface); border: 1px solid var(--rule); border-radius: 10px;
}
.map__column { display: grid; grid-template-rows: auto 1fr; gap: 10px; padding-bottom: 12px; }
.map__head { display: grid; gap: 2px; padding-bottom: 8px; border-bottom: 3px solid; }
.map__head p { font-size: 12px; color: var(--ink-muted); }
.map__column--trivial .map__head { border-color: var(--undo-trivial); }
.map__column--cheap .map__head { border-color: var(--undo-cheap); }
.map__column--costly .map__head { border-color: var(--undo-costly); }
.map__column--irreversible .map__head { border-color: var(--undo-irreversible); }
.map__chips { display: grid; gap: 6px; align-content: start; }
.chip { font-size: 13px; padding: 6px 8px; border-radius: 6px; border: 1.5px dashed var(--rule); }
.chip a { color: inherit; text-decoration: none; display: block; }
.chip a:hover, .chip a:focus-visible { text-decoration: underline; }
.chip__lane { display: block; font-size: 11px; color: var(--ink-muted); }
.chip--awaiting-answer { border: 2px solid var(--accent); background: var(--accent-wash); }
.chip--awaiting-answer .chip__lane { color: var(--accent); font-weight: 600; }
.chip--awaiting-reconfirmation { border: 2px dashed var(--accent); }
.chip--awaiting-reconfirmation .chip__lane { color: var(--accent); font-weight: 600; }
.chip--firm { border: 1.5px solid var(--ink-muted); }
.map__rule { font-size: 12px; color: var(--ink-muted); padding-top: 8px; border-top: 1px solid var(--rule); }
.map__rule--user { grid-column: 1 / 3; }
.map__rule--agent { grid-column: 3 / 5; }

/* Decision cards. Dashed edges mean tentative; solid edges mean an answer is required. */
.decision {
  display: grid; gap: 14px; padding: 20px; background: var(--surface);
  border: 1px solid var(--rule); border-left: 4px solid var(--accent); border-radius: 10px;
  scroll-margin-top: 16px;
}
.decision--awaiting-reconfirmation { border-left-style: dashed; }
.decision__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 16px; }
.decision__question { font-size: 17px; max-width: 65ch; }
/* Decision card: show first (pictures, samples), then compare (matrix, risks), then tell. */
.option__key {
  font: 700 13px var(--font-mono); width: 22px; height: 22px; display: inline-grid; place-items: center;
  border-radius: 50%; border: 1.5px solid var(--ink); vertical-align: middle;
}
.reconfirm { padding: 10px 12px; border-radius: 6px; border: 1.5px dashed var(--undo-costly); font-size: 14px; }
.reconfirm ul { list-style: disc; padding-left: 20px; }
figure { margin: 0; }
figcaption { font-size: 13px; font-weight: 600; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.showcase { display: grid; gap: 12px; }
.pictures { display: grid; gap: 8px; }
.picture { display: grid; gap: 6px; padding: 10px 12px; border: 1px solid var(--rule); border-radius: 8px; overflow-x: auto; }
.picture.is-preferred, .sample.is-preferred { border: 2px solid var(--accent); background: var(--accent-wash); }
.picture.is-preferred .diagram .shape { fill: var(--surface); }
.legend { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; font-size: 12px; color: var(--ink-muted); }
.legend__swatch { width: 22px; height: 0; border-top: 3px solid var(--ink-muted); margin-left: 10px; }
.legend__swatch--added { border-top: 3px dashed var(--added); margin-left: 0; }
.legend__swatch--removed { border-top: 2px dotted var(--ink-muted); opacity: 0.6; }
.legend__swatch--pain { border-top-color: var(--pain); }
.samples { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
.sample { display: grid; gap: 6px; align-content: start; padding: 10px 12px; border: 1px solid var(--rule); border-radius: 8px; min-width: 0; }
.sample__scroll { overflow-x: auto; }
.sample table { border-collapse: collapse; width: 100%; font: 12px var(--font-mono); background: var(--surface); }
.sample th, .sample td { padding: 3px 8px; border: 1px solid var(--rule); text-align: left; white-space: nowrap; }
.sample th { font-family: var(--font-body); font-weight: 600; color: var(--ink-muted); background: var(--paper); }
.sample__note { font-size: 12px; color: var(--ink-muted); }

.decision__compare { display: flex; flex-wrap: wrap; gap: 16px; align-items: start; }
.matrix__scroll { flex: 3 1 420px; min-width: 0; overflow-x: auto; }
.matrix { border-collapse: collapse; width: 100%; font-size: 13px; }
.matrix th, .matrix td { padding: 7px 10px; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; }
.matrix thead th { font-size: 14px; vertical-align: bottom; min-width: 130px; }
.matrix tbody th { font-weight: 400; color: var(--ink-muted); min-width: 150px; max-width: 200px; }
.matrix small { display: block; font-size: 12px; font-weight: 400; color: var(--ink-muted); }
.matrix .is-preferred { background: var(--accent-wash); }
.matrix thead .is-preferred { border-top: 3px solid var(--accent); }
.matrix__divider th, .matrix__divider td { border-top: 2px solid var(--rule); }
.ball { display: inline-block; width: 16px; height: 16px; border-radius: 50%; border: 2px solid; vertical-align: -3px; }
.ball--strong { color: var(--good); background: currentColor; }
.ball--fair { color: var(--mixed); background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.ball--weak { color: var(--poor); }

.risks { flex: 1 1 260px; display: grid; gap: 6px; }
.risks__body { display: flex; flex-wrap: wrap; gap: 10px; align-items: start; }
.risk-grid { flex: none; }
.risk-grid__cell { stroke: var(--surface); stroke-width: 2; fill: var(--paper); }
.risk-grid__cell--2 { fill: color-mix(in srgb, var(--mixed) 22%, var(--surface)); }
.risk-grid__cell--3 { fill: color-mix(in srgb, var(--mixed) 45%, var(--surface)); }
.risk-grid__cell--4 { fill: color-mix(in srgb, var(--poor) 50%, var(--surface)); }
.risk-grid__axis { font: 10px var(--font-body); fill: var(--ink-muted); text-anchor: middle; }
.risk-grid__marker circle { fill: var(--ink); }
.risk-grid__marker text { font: 700 10px var(--font-mono); fill: var(--surface); text-anchor: middle; }
.risks__legend { flex: 1 1 150px; display: grid; gap: 4px; font-size: 12px; margin: 0; padding: 0; list-style: none; }
.risks__marker { font: 700 10px var(--font-mono); padding: 1px 5px; border-radius: 999px; background: var(--ink); color: var(--surface); }

.hardening { display: grid; gap: 6px; }
.hardening__track { display: flex; align-items: stretch; font-size: 12px; font-weight: 600; }
.hardening__open { flex: 1; padding: 5px 10px; border: 1.5px dashed var(--good); color: var(--good); border-right: 0; border-radius: 6px 0 0 6px; }
.hardening__gate { display: flex; align-items: center; gap: 5px; padding: 5px 10px; background: var(--ink); color: var(--surface); white-space: nowrap; }
.hardening__gate .icon { fill: currentColor; stroke: currentColor; }
.hardening__closed { flex: 1; padding: 5px 10px; border-radius: 0 6px 6px 0; background: currentColor; }
.hardening__closed::first-line { color: var(--surface); }
.hardening__event { font-size: 13px; color: var(--ink-muted); }

.recommendation { max-width: 75ch; }
.recommendation .level { margin-left: 6px; }
.decision__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding-top: 12px; border-top: 1px solid var(--rule); font-size: 13px; }
.facts { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--ink-muted); }
.basis--invalidated s { text-decoration-color: var(--poor); }
.fine-print { color: var(--ink-muted); }
.fine-print summary { cursor: pointer; }
.fine-print p { max-width: 65ch; padding-top: 4px; }
.reply { margin-left: auto; font-size: 14px; color: var(--ink-muted); }

/* Pointing at one option dims the others wherever they appear on the card. */
.decision:has([data-option='a']:hover) [data-option]:not([data-option='a']),
.decision:has([data-option='b']:hover) [data-option]:not([data-option='b']),
.decision:has([data-option='c']:hover) [data-option]:not([data-option='c']),
.decision:has([data-option='d']:hover) [data-option]:not([data-option='d']) { opacity: 0.35; }
[data-option] { transition: opacity 120ms; }
.questions { display: grid; gap: 6px; max-width: 75ch; }
.reply { font-size: 14px; color: var(--ink-muted); }

/* Panels, scrolling wrappers, and tables shared by the sections. */
.panel { display: grid; gap: 8px; padding: 14px 16px; background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; }
.scroll { overflow-x: auto; }
.grid-table { border-collapse: collapse; width: 100%; font-size: 13px; background: var(--surface); border: 1px solid var(--rule); }
.grid-table th, .grid-table td { padding: 8px 12px; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; }
.grid-table thead th { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); background: var(--paper); }
.grid-table tbody th { font-weight: 600; min-width: 170px; }
.grid-table small { display: block; font-weight: 400; font-size: 12px; color: var(--ink-muted); }
.grid-table ul { display: grid; gap: 3px; }
.grid-table kbd { white-space: nowrap; }
.status { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--rule); white-space: nowrap; }
.kind--constraint { color: var(--poor); font-weight: 700; }
.kind--assumption { color: var(--mixed); font-weight: 700; }
.context-row--invalidated s { text-decoration-color: var(--poor); }
.lines { font-variant-numeric: tabular-nums; font-weight: 600; white-space: nowrap; }
.lines--yellow-flag, .lines--yellow-flag small { color: var(--mixed); }
.lines--red-flag, .lines--red-flag small { color: var(--poor); }
.slice-row--merged { opacity: 0.6; }
.checkpoint { display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 8px 14px; border: 1.5px dashed var(--undo-costly); border-radius: 8px; font-size: 13px; }
.log__row--decided-by-agent th, .log__row--decided-with-user th { border-left: 3px dashed var(--ink-muted); }
.log__row--firm th { border-left: 3px solid var(--ink); }
.log__row--history { opacity: 0.6; }
.legend__edge { width: 0; height: 14px; margin-left: 10px; border-left: 3px dashed var(--ink-muted); }
.legend__edge--firm { border-left: 3px solid var(--ink); }
.legend__edge:first-child { margin-left: 0; }

/* Diagrams: grey is unchanged, blue with moving dashes is new, dashed grey is removed, red is pain. */
/* A diagram keeps its size so its labels stay readable; its container scrolls sideways instead. */
.diagram { display: block; max-width: none; height: auto; }
.diagram text { font: 12px var(--font-body); fill: var(--ink); text-anchor: middle; }
.diagram .shape { fill: var(--surface); stroke: var(--ink-muted); stroke-width: 1.5; }
.diagram .shape--lid { fill: none; }
.diagram .node--actor .shape { fill: var(--paper); }
.diagram .node--external .shape { stroke-dasharray: 5 3; }
.diagram .link path { fill: none; stroke: var(--ink-muted); stroke-width: 1.5; }
.diagram .link text {
  font-size: 11px; fill: var(--ink-muted);
  paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round;
}
.arrowhead { fill: var(--ink-muted); }
.diagram .tone--added .shape { stroke: var(--added); stroke-width: 2.5; fill: var(--added-wash); }
.diagram .link.tone--added path { stroke: var(--added); stroke-width: 2.5; stroke-dasharray: 7 5; animation: flow 0.9s linear infinite; }
.diagram .link.tone--added text { fill: var(--added); font-weight: 600; }
.arrowhead.tone--added { fill: var(--added); }
.diagram .tone--pain .shape { stroke: var(--pain); stroke-width: 2.5; fill: var(--pain-wash); }
.diagram .link.tone--pain path { stroke: var(--pain); stroke-width: 2.5; }
.diagram .link.tone--pain text { fill: var(--pain); font-weight: 600; }
.arrowhead.tone--pain { fill: var(--pain); }
.diagram .pain-mark circle { fill: var(--pain); animation: pulse 1.6s ease-in-out infinite; }
.diagram .pain-mark text { fill: var(--surface); font-weight: 700; }
.diagram .tone--removed { opacity: 0.45; }
.diagram .tone--removed .shape, .diagram .link.tone--removed path { stroke-dasharray: 3 4; }
.diagram .tone--removed text { text-decoration: line-through; }
@keyframes flow { to { stroke-dashoffset: -12; } }
@keyframes pulse { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) {
  .diagram .link path, .diagram .pain-mark circle { animation: none; }
}

/* Plan flowchart and problem tree. */
.plan-link { fill: none; stroke: var(--ink-muted); stroke-width: 1.5; }
.plan-link--waits { stroke: var(--accent); stroke-dasharray: 5 4; }
.diagram .plan-slice text, .diagram .problem-box text { text-anchor: start; }
.plan-slice .shape, .problem-box .shape { fill: var(--surface); stroke: var(--ink-muted); stroke-width: 1.5; }
.plan-slice--merged .shape { fill: var(--paper); }
.plan-slice--merged { opacity: 0.7; }
.plan-slice--in-progress .shape, .plan-slice--in-review .shape { stroke: var(--accent); stroke-width: 2.5; }
.plan-slice.is-waiting .shape { stroke-dasharray: 6 4; }
.diagram .plan-slice__id, .diagram .problem-box__id { font: 700 12px var(--font-mono); fill: var(--accent); }
.diagram .plan-slice__status, .diagram .problem-box__status { font-size: 10px; fill: var(--ink-muted); }
.diagram .plan-slice__title { font-size: 11.5px; }
.diagram .problem-box__title { font-size: 12px; font-weight: 600; }
.plan-slice__risk { fill: none; stroke: var(--ink-muted); stroke-width: 1.2; }
.plan-slice__risk.is-filled { fill: var(--ink-muted); }
.plan-slice__track { fill: var(--paper); stroke: var(--rule); }
.plan-slice__fill { fill: var(--good); }
.load--yellow-flag .plan-slice__fill { fill: var(--mixed); }
.load--red-flag .plan-slice__fill { fill: var(--poor); }
.plan-slice__flag { stroke: var(--ink-muted); stroke-width: 1.5; }
.plan-slice__lock circle { fill: var(--ink); }
.plan-slice__lock rect { fill: var(--surface); }
.plan-slice__lock path { fill: none; stroke: var(--surface); stroke-width: 1.4; }
.plan-gate polygon { fill: var(--accent-wash); stroke: var(--accent); stroke-width: 2; }
.diagram .plan-gate text { font: 700 11px var(--font-mono); fill: var(--accent); }
.diagram .plan-gate .plan-gate__mark { font: 9px var(--font-body); }
.problem-box--draft .shape { stroke-dasharray: 6 4; }
.problem-box--resolved { opacity: 0.6; }
.problem-box:first-of-type .shape { stroke: var(--ink); stroke-width: 2.5; }
.problem-box__waiting rect { fill: var(--accent); }
.diagram .problem-box__waiting text { font-size: 10px; font-weight: 700; fill: var(--surface); text-anchor: middle; }
.legend__bar { width: 26px; height: 6px; border-radius: 3px; background: var(--good); }
.legend__dots { width: 22px; height: 7px; margin-left: 10px; background: radial-gradient(circle, var(--ink-muted) 3px, transparent 3.5px) 0 0 / 8px 7px; }
.legend__gate { width: 10px; height: 10px; margin: 0 2px 0 12px; transform: rotate(45deg); border: 2px solid var(--accent); background: var(--accent-wash); }
.legend__lock { width: 12px; height: 12px; margin-left: 10px; border-radius: 50%; background: var(--ink); }

/* Story strip: who does what, left to right, with the reason written on any step that hurts. */
.stories { display: grid; gap: 12px; }
.story-frame { padding: 16px 18px; border: 1px solid var(--rule); border-radius: 12px; }
.story-frame.is-preferred { padding: 15px 17px; border: 2px solid var(--accent); }
.story { display: grid; gap: 10px; }
.story__head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.story__label { font-size: 13px; font-weight: 700; color: var(--ink-muted); display: inline-flex; align-items: center; gap: 6px; }
.story__says { font-size: 17px; font-weight: 650; line-height: 1.3; flex-basis: 100%; }
.steps { display: flex; align-items: stretch; margin: 0; padding: 0 0 2px; list-style: none; overflow-x: auto; }
.step {
  position: relative; flex: 1 1 0; min-width: 150px; max-width: 240px;
  display: grid; align-content: start; gap: 4px; padding: 11px 13px 12px;
  border-radius: 11px; border: 1.5px solid transparent; background: var(--paper);
}
.step + .step { margin-left: 34px; }
.step + .step::before { content: ''; position: absolute; left: -30px; top: 50%; width: 24px; height: 2px; background: var(--connector); }
.step + .step::after {
  content: ''; position: absolute; left: -13px; top: 50%; width: 8px; height: 8px;
  border-top: 2px solid var(--connector); border-right: 2px solid var(--connector);
  transform: translateY(-4px) rotate(45deg);
}
.step__who { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--ink-muted); }
.step__who svg { flex: none; width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; }
.step__does { font-size: 15px; font-weight: 600; line-height: 1.3; }
.step--outside { background: var(--surface); border: 1.5px dashed var(--connector); }
.step--new { background: var(--accent-wash); border-color: var(--accent); }
.step__new {
  margin-left: auto; font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
  padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--surface);
}
.step--hurts { background: var(--pain-wash); border-color: var(--pain); }
.step__hurts {
  display: flex; align-items: flex-start; gap: 6px; margin-top: 4px; padding-top: 7px;
  border-top: 1px solid color-mix(in srgb, var(--pain) 35%, transparent); font-size: 13px; line-height: 1.3;
}
.mark { flex: none; width: 16px; height: 16px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--surface); }
.mark--bad { background: var(--pain); }
.mark--good { background: var(--good); }
.story__gone { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 0; padding: 0; list-style: none; font-size: 13.5px; }
.story__gone li { display: flex; align-items: center; gap: 6px; }

@media (max-width: 720px) {
  .map { grid-template-columns: 1fr; }
  .map__rule--user, .map__rule--agent { grid-column: 1; }
  .map__rule--user { grid-row: 3; }
}
`;
