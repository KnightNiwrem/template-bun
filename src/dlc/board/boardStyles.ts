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
/** The option keys a decision may use; the rules that follow a pick are written out for each. */
const OPTION_KEYS = ['a', 'b', 'c', 'd'] as const;

/**
 * For the option whose radio button is checked: show its panel and its notes, and draw its
 * markers, line, sample, and risks in the accent colour.
 */
const PICK_RULES = OPTION_KEYS.map((key) => {
  const picked = `.decision:has(input[value='${key}']:checked)`;
  const own = `[data-option='${key}']`;
  return [
    `${picked} .explorer__panel${own} { display: grid; }`,
    `${picked} .profile__note${own} { display: inline; }`,
    `${picked} .profile__marker${own} circle, ${picked} .risks__marker${own} circle { fill: var(--accent); stroke: var(--accent); }`,
    `${picked} .profile__marker${own} text, ${picked} .risks__marker${own} text { fill: var(--surface); }`,
    `${picked} .sample${own} { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }`,
    `${picked} .risks__item${own} .risks__number { border-color: var(--accent); background: var(--accent); color: var(--surface); }`,
    `${picked} .matrix ${own} { background: var(--accent-wash); }`,
  ].join('\n');
}).join('\n');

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
.needs { display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 18px; font-weight: 600; }
.needs span { font-weight: 400; }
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
/* Flow: each actor a lane, steps left to right, a line following the work across lanes. */
.flow__scroll { overflow-x: auto; }
.flow { display: block; max-width: 100%; height: auto; min-width: 640px; font-family: var(--font); }
.flow__band { fill: none; }
.flow__band--tinted { fill: var(--wash); opacity: 0.55; }
.flow__icon { fill: none; stroke: var(--ink-muted); stroke-width: 1.5; }
.flow__who { font-size: 13.5px; font-weight: 600; fill: var(--ink-muted); }
.flow__lane--empty { opacity: 0.4; }
.flow__line { fill: none; stroke: var(--connector); stroke-width: 2; }
.flow__arrowhead { fill: var(--connector); }
.flow__box { fill: var(--surface); stroke: var(--connector); stroke-width: 1.5; }
.flow__node--outside .flow__box { stroke-dasharray: 5 4; }
.flow__node--new .flow__box { fill: var(--accent-wash); stroke: var(--accent); }
.flow__node--hurts .flow__box { fill: var(--bad-wash); stroke: var(--bad); }
.flow__does { font-size: 15px; font-weight: 600; fill: var(--ink); }
.flow__hurts { font-size: 13px; fill: var(--ink); }
.flow__mark { font-size: 13px; font-weight: 800; fill: var(--bad); }
.flow__rule { stroke: var(--bad); stroke-opacity: 0.35; }
.flow__new { font-size: 10.5px; font-weight: 700; letter-spacing: 0.06em; fill: var(--accent); }
.flow__token { fill: var(--ink); stroke: var(--surface); stroke-width: 2; }
.flow__stuck { fill: none; stroke: var(--bad); stroke-width: 3; }
@media (prefers-reduced-motion: reduce) { .flow__token, .flow__stuck { display: none; } }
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
.reconfirm { display: grid; gap: 14px; padding: 18px 20px; border-radius: 12px; background: var(--warn-wash); }
figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; }

/* Explorer: pick an option, and every view of the decision follows the pick. */
.explorer { display: grid; gap: 16px; }
.explorer__tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.explorer__tab { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border: 1.5px solid var(--rule); border-radius: 999px; background: var(--surface); font-weight: 600; cursor: pointer; }
.explorer__tab:hover { border-color: var(--accent); }
.explorer__tab input { position: absolute; opacity: 0; pointer-events: none; }
.explorer__tab:has(input:checked) { border-color: var(--accent); background: var(--accent-wash); box-shadow: inset 0 0 0 1px var(--accent); }
.explorer__tab:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.explorer__panel { display: grid; gap: 16px; padding: 22px; border: 2px solid var(--accent); border-radius: 14px; }
.explorer__name { display: none; align-items: center; gap: 8px; font-size: 19px; }
.explorer__why { max-width: 70ch; }
.explorer__today { font-size: 17px; }
.explorer__facts { display: grid; grid-template-columns: minmax(120px, 0.6fr) minmax(0, 2.4fr) minmax(150px, 0.9fr); gap: 12px; margin: 0; }
.explorer__facts > div { display: grid; align-content: start; gap: 4px; padding: 14px 16px; border-radius: 10px; background: var(--wash); }
.explorer__facts dt { font-size: 12.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-muted); }
.explorer__facts dd { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 16px; font-weight: 600; }
.explorer__facts dd span:last-child { font-size: 15px; font-weight: 400; }
.story-frame { padding: 18px; border: 1px solid var(--rule); border-radius: 12px; }
.samples { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
.sample { display: grid; gap: 10px; align-content: start; min-width: 0; padding: 16px; border: 1.5px solid var(--rule); border-radius: 12px; }
.sample__scroll { overflow-x: auto; }
.sample table { width: 100%; border-collapse: collapse; font: 13.5px var(--mono); }
.sample th, .sample td { padding: 6px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--rule); }
.sample th { font: 600 13px var(--font); color: var(--ink-muted); background: var(--wash); }
.sample__note { font-size: 14.5px; }

/* Trade-off profile: each option a lettered marker per row, joined into a line. */
.profile, .risks { display: grid; gap: 12px; }
.profile__drawing { display: block; max-width: 100%; height: auto; min-width: 720px; font-family: var(--font); }
.profile__band { fill: none; }
.profile__band--tinted { fill: var(--wash); opacity: 0.55; }
.profile__axis { font-size: 12.5px; font-weight: 600; fill: var(--ink-muted); }
.profile__label { font-size: 14px; font-weight: 600; fill: var(--ink); }
.profile__track { stroke: var(--connector); stroke-width: 1.5; }
.profile__stop { fill: var(--connector); }
.profile__tie { fill: var(--surface); stroke: var(--connector); stroke-width: 1.5; }
.profile__marker circle { fill: var(--surface); stroke: var(--ink-muted); stroke-width: 1.5; }
.profile__marker text { font: 700 13px var(--mono); fill: var(--ink-muted); }
.profile__note-text { font-size: 13.5px; fill: var(--ink); }

/* Risk grid: how likely against how bad, with the list beside it. */
.risks__body { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 28px; align-items: start; }
.risks__body--list { grid-template-columns: minmax(0, 1fr); }
.risks__grid { display: block; max-width: 100%; height: auto; font-family: var(--font); }
.risks__cell { fill: var(--wash); }
.risks__cell--2 { fill: var(--warn-wash); }
.risks__cell--3, .risks__cell--4 { fill: var(--bad-wash); }
.risks__tick { font-size: 12.5px; fill: var(--ink-muted); }
.risks__axis { font-size: 12.5px; font-weight: 600; fill: var(--ink-muted); }
.risks__marker circle { fill: var(--surface); stroke: var(--ink-muted); stroke-width: 1.5; }
.risks__marker text { font: 700 13px var(--mono); fill: var(--ink-muted); }
.risks__list { display: grid; gap: 14px; }
.risks__item { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 12px; }
.risks__item > div { display: grid; gap: 2px; }
.risks__item span { font-size: 15px; }
.risks__number { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; border: 1.5px solid var(--ink-muted); font: 700 13px var(--mono); color: var(--ink-muted); }
.risks__item .option__key { padding: 0 6px; font-size: 13px; }

/* The pick: the chosen option is lit in every view, and only its panel and notes are shown. */
@supports selector(:has(*)) {
  .explorer__panel, .profile__note { display: none; }
  .explorer__name { display: none; }
}
@supports not selector(:has(*)) {
  .explorer__name { display: flex; }
}
${PICK_RULES}

/* What a decision stands on: a slab on pillars, with a pillar that gave way drawn broken. */
.foundation { display: grid; }
.foundation__slab { padding: 12px 18px; border-radius: 10px; background: var(--ink); color: var(--surface); font-weight: 700; text-align: center; }
.foundation__pillars { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; padding: 0 18px; }
.foundation__pillar { display: grid; align-content: start; gap: 6px; padding: 14px 16px 18px; border: 1.5px solid var(--connector); border-top: 0; background: var(--surface); font-size: 15px; }
.foundation__pillar--broken { border: 2px dashed var(--bad); border-top: 0; background: var(--bad-wash); }
.foundation__pillar--broken s { text-decoration-color: var(--bad); }
.foundation__verdict { color: var(--bad); }
.foundation__ground { height: 6px; border-radius: 3px; background: var(--connector); }

/* The comparison as a table, for looking a rating up. */
.matrix__scroll { min-width: 0; overflow-x: auto; }
.matrix { width: 100%; border-collapse: collapse; font-size: 15px; }
.matrix th, .matrix td { padding: 12px 14px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--rule); }
.matrix thead th { min-width: 150px; vertical-align: bottom; font-size: 16px; }
.matrix tbody th { min-width: 170px; max-width: 230px; font-weight: 600; }
.matrix__divider th, .matrix__divider td { border-top: 2px solid var(--rule); }
.ball { display: inline-block; width: 20px; height: 20px; border-radius: 50%; border: 2px solid; vertical-align: -4px; }
.ball--strong { color: var(--good); background: currentColor; }
.ball--fair { color: var(--warn); background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.ball--weak { color: var(--bad); }
.ball + small { margin-top: 4px; }
.matrix__scroll .legend { align-items: center; gap: 6px; padding-top: 12px; font-size: 14px; color: var(--ink-muted); }
.matrix__scroll .legend .ball { width: 13px; height: 13px; margin-left: 12px; vertical-align: -1px; }
.matrix__scroll .legend .ball:first-child { margin-left: 0; }

.hardening { display: grid; gap: 10px; }
.hardening__track { display: flex; align-items: stretch; font-size: 14.5px; font-weight: 700; }
.hardening__open { flex: 1; padding: 9px 14px; border-radius: 8px 0 0 8px; background: var(--good-wash); }
.hardening__gate { display: flex; align-items: center; gap: 6px; padding: 9px 14px; background: var(--ink); color: var(--surface); white-space: nowrap; }
.hardening__closed { flex: 1; padding: 9px 14px; border-radius: 0 8px 8px 0; background: var(--undo-color); color: var(--surface); }
.hardening__event { font-size: 15px; }

.facts { display: grid; gap: 8px; font-size: 15px; max-width: 80ch; }
.reply { font-size: 17px; font-weight: 600; }

/* Plan: sizes against the review budget, then the pull requests in order. */
.next-steps { display: grid; gap: 8px; padding-left: 24px; list-style: decimal; font-size: 18px; max-width: 70ch; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 14.5px; }
.legend span { display: inline-flex; align-items: center; gap: 7px; }
.legend__state { display: inline-block; width: 13px; height: 13px; border-radius: 3px; }

/* Plan map: the problem branching into parts, and each part's pull requests against the budget. */
.plan-map { display: grid; gap: 18px; }
.plan-map figcaption { justify-content: space-between; font-size: 16px; }
.plan-map figcaption .quiet { font-size: 15px; }
.plan-map__drawing { display: block; max-width: 100%; height: auto; min-width: 720px; font-family: var(--font); }
.plan-map__band { fill: none; }
.plan-map__band--tinted { fill: var(--wash); opacity: 0.55; }
.plan-map__root { fill: var(--ink); }
.plan-map__root-text { font-size: 14.5px; font-weight: 600; fill: var(--surface); }
.plan-map__branch { fill: none; stroke: var(--connector); stroke-width: 1.5; }
.plan-map__part { font-size: 13.5px; font-weight: 600; fill: var(--ink); }
.plan-map__baseline { stroke: var(--connector); stroke-width: 1; }
.plan-map__flag { stroke: var(--connector); stroke-width: 1; stroke-dasharray: 3 4; }
.plan-map__flag-label, .plan-map__order { font-size: 11.5px; fill: var(--ink-muted); }
.plan-map__order { font-family: var(--mono); font-weight: 600; }
.plan-map__lines { font-size: 11px; font-weight: 600; fill: var(--ink-muted); }
.plan-map__title { font-size: 12.5px; fill: var(--ink); }
.plan-map__pr .plan-map__link { opacity: 0; }
.plan-map__pr:hover .plan-map__link { opacity: 1; stroke: var(--ink); stroke-width: 1.5; }
.plan-map__link { fill: none; pointer-events: none; }
.plan-map__pr path, i.plan-map__pr--planned { fill: var(--connector); background: var(--connector); }
.plan-map__pr--built path, i.plan-map__pr--built { fill: var(--ink-muted); background: var(--ink-muted); }
.plan-map__pr--merged path, i.plan-map__pr--merged { fill: var(--good); background: var(--good); }
.plan-map__pr--in-review path, i.plan-map__pr--in-review { fill: var(--accent); background: var(--accent); }
.plan-map__pr--in-progress path, i.plan-map__pr--in-progress { fill: var(--accent); background: var(--accent); opacity: 0.6; }
.plan-map__pr--waiting path { fill: var(--accent-wash); stroke: var(--accent); stroke-width: 1.5; }
i.plan-map__pr--waiting { background: var(--accent-wash); box-shadow: inset 0 0 0 1.5px var(--accent); }
.plan-map__pr.load--yellow-flag .plan-map__lines { fill: var(--warn); font-size: 12.5px; font-weight: 800; }
.plan-map__pr.load--red-flag .plan-map__lines { fill: var(--bad); font-size: 12.5px; font-weight: 800; }
.plan-map__pr:hover path { stroke: var(--ink); stroke-width: 2; }
.plan-map__gate { fill: var(--accent); }
.plan-map__gate-number { font-size: 12.5px; font-weight: 700; fill: var(--surface); }
.plan-map__hardening line { stroke: var(--warn); stroke-width: 1.5; stroke-dasharray: 5 4; }
.plan-map__hardening svg { fill: var(--warn); stroke: var(--warn); }
.plan-map__hardening text { font-size: 12.5px; font-weight: 700; fill: var(--ink); }

/* Decision map: what undoing costs, left to right; who decides, top to bottom. */
.map { display: grid; gap: 12px; padding: 22px 24px; background: var(--surface); border: 1px solid var(--rule); border-radius: 16px; }
.map figcaption { font-size: 16px; }
.map table { width: 100%; border-collapse: separate; border-spacing: 6px; table-layout: fixed; }
.map thead td { width: 190px; }
.map thead th { padding: 0 6px 4px; text-align: left; vertical-align: bottom; font-weight: 400; }
.map thead .undo { font-size: 14px; }
.map tbody th { padding: 10px 12px 10px 0; text-align: left; font-size: 15px; font-weight: 600; }
.map__cell, .map__closed { height: 52px; padding: 8px 12px; border-radius: 10px; background: var(--wash); }
.map__row--waiting .map__cell { background: var(--accent-wash); }
.map__closed { text-align: center; font-size: 14px; color: var(--ink-muted); background: repeating-linear-gradient(135deg, var(--wash) 0 8px, transparent 8px 16px); border: 1px dashed var(--connector); }
.map__ask { display: inline-block; padding: 3px 12px; margin-right: 6px; border-radius: 999px; background: var(--accent); color: var(--surface); font-size: 14.5px; font-weight: 700; text-decoration: none; white-space: nowrap; }
.map__dot { display: inline-block; width: 16px; height: 16px; margin: 3px 5px 3px 0; border-radius: 50%; background: var(--ink-muted); vertical-align: middle; }
.map__dot--firm { border-radius: 4px; background: var(--ink); }
.map .legend { font-size: 14px; color: var(--ink-muted); }
.map .legend i { font-style: normal; margin: 0; }
.plan-map__gate-key { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: var(--surface); font-size: 12.5px; font-weight: 700; font-style: normal; }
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
  .ask__row { padding: 16px; }
  .ask__detail { padding: 20px 16px 24px; }
  .taken__line { grid-template-columns: 1fr; }
}
`;
