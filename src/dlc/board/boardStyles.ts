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
    color-scheme: dark;
  }
}
:root[data-theme='dark'] {
  --paper: #13161b;
  --surface: #1c2028;
  --ink: #e7e9ee;
  --ink-muted: #9ba4b4;
  --rule: #2f3541;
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
.eyebrow { font-size: 13px; color: var(--ink-muted); }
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
.status { font-weight: 600; }

.section { display: grid; gap: 16px; }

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
.stakes { display: grid; gap: 4px; font-size: 13px; }
.stakes div { display: flex; flex-wrap: wrap; gap: 0 8px; }
.stakes dt { color: var(--ink-muted); }
.reconfirm { padding: 10px 12px; border-radius: 6px; border: 1.5px dashed var(--undo-costly); font-size: 14px; }
.reconfirm ul { list-style: disc; padding-left: 20px; }
.options { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.option {
  display: flex; flex-direction: column; gap: 10px;
  padding: 14px; border: 1px solid var(--rule); border-radius: 8px; font-size: 14px;
}
.option--preferred { border: 2px solid var(--accent); background: var(--accent-wash); }
.option__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.option__key {
  font: 700 13px var(--font-mono); width: 22px; height: 22px; display: grid; place-items: center;
  border-radius: 50%; border: 1.5px solid var(--ink);
}
.option > p { color: var(--ink-muted); }
.points { display: grid; gap: 4px; align-content: start; }
.points li { padding-left: 20px; position: relative; }
.points li::before { position: absolute; left: 0; font-weight: 700; width: 14px; text-align: center; }
.points--gain li::before { content: '+'; color: var(--undo-trivial); }
.points--cost li::before { content: '\\2212'; color: var(--undo-costly); }
.points--risk li::before { content: '!'; color: var(--undo-irreversible); }
.risk__levels { display: flex; flex-wrap: wrap; gap: 2px 12px; }
.option__foot { display: grid; gap: 4px; padding-top: 10px; border-top: 1px solid var(--rule); margin-top: auto; }
.option__undo { font-size: 13px; color: var(--ink-muted); }
.recommendation { max-width: 75ch; }
.recommendation .level { margin-left: 6px; }
.basis { display: grid; gap: 6px; font-size: 13px; }
.basis h4 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); }
.basis ul { display: grid; gap: 4px; }
.basis__item--invalidated { text-decoration: line-through; text-decoration-color: var(--undo-irreversible); }
.basis__item--invalidated .tag { display: inline-block; text-decoration: none; }
.questions { display: grid; gap: 6px; max-width: 75ch; }
.reply { font-size: 14px; color: var(--ink-muted); }

/* Shared label-and-value rows. */
.slice__facts, .log__facts, .brief { display: grid; gap: 6px; font-size: 13px; }
.slice__facts > div, .log__facts > div, .brief > div { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 0 12px; }
.slice__facts dt, .log__facts dt, .brief dt { color: var(--ink-muted); }
.status { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--rule); white-space: nowrap; }
.status--in-progress, .status--in-review { border-color: var(--accent); color: var(--accent); }

/* Plan: a ladder of slices, each drawn against the review budget. */
.plan { display: grid; gap: 10px; padding: 0; margin: 0; list-style: none; }
.slice { display: grid; gap: 10px; padding: 16px 20px; background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; }
.slice--merged { opacity: 0.7; }
.slice__head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.slice__head h3 { font-size: 16px; margin-right: auto; }
.size { display: grid; grid-template-columns: minmax(120px, 360px) auto 1fr; align-items: center; gap: 10px; font-size: 13px; }
.size__track { position: relative; height: 10px; border-radius: 5px; background: var(--paper); border: 1px solid var(--rule); }
.size__fill { height: 100%; border-radius: 5px; background: var(--undo-trivial); }
.size__track i { position: absolute; top: -4px; bottom: -4px; width: 2px; background: var(--ink-muted); }
.size__lines { font-variant-numeric: tabular-nums; font-weight: 600; }
.size--yellow-flag .size__fill { background: var(--undo-costly); }
.size--yellow-flag .size__note { color: var(--undo-costly); font-weight: 600; }
.size--red-flag .size__fill { background: var(--undo-irreversible); }
.size--red-flag .size__note { color: var(--undo-irreversible); font-weight: 600; }
.checkpoint { padding: 10px 16px; border: 1.5px dashed var(--undo-costly); border-radius: 10px; font-size: 14px; }
.checkpoint ul { padding-top: 4px; display: grid; gap: 2px; }

/* Understanding: the problem in full, then context in three columns. */
.brief { padding: 16px 20px; background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; font-size: 14px; }
.context { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
.context__column { display: grid; gap: 8px; align-content: start; padding: 16px; background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; }
.context__column h3 { font-size: 15px; }
.context__column > .quiet { font-size: 12px; }
.context__column ul { display: grid; gap: 12px; }
.context__item { display: grid; gap: 2px; justify-items: start; font-size: 14px; }
.context__item--invalidated .context__statement { text-decoration: line-through; text-decoration-color: var(--undo-irreversible); }
.context__source { font-size: 12px; color: var(--ink-muted); }

/* Decision log: dashed means tentative, solid means firm. */
.log { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 12px; }
.log__entry { display: grid; gap: 8px; align-content: start; padding: 16px; background: var(--surface); border: 2px dashed var(--rule); border-radius: 10px; font-size: 14px; }
.log__entry--firm { border: 2px solid var(--ink-muted); }
.log__entry--history { opacity: 0.65; border-style: dotted; }
.log__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }
.log__head h3 { font-size: 16px; }
.log__facts > div { grid-template-columns: 100px minmax(0, 1fr); }

/* Diagrams: grey is unchanged, blue with moving dashes is new, dashed grey is removed, red is pain. */
.diagram { display: block; max-width: 100%; height: auto; }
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

@media (max-width: 720px) {
  .map { grid-template-columns: 1fr; }
  .map__rule--user, .map__rule--agent { grid-column: 1; }
  .map__rule--user { grid-row: 3; }
  .slice__facts > div, .brief > div { grid-template-columns: 1fr; }
  .size { grid-template-columns: 1fr auto; }
  .size__note { grid-column: 1 / -1; }
}
`;
