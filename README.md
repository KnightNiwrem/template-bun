# Bun Template

This project is bootstrapped with a minimal Bun and TypeScript configuration, using Biome for linting
and formatting.

## Getting started

Install [Bun](https://bun.sh/docs/installation) 1.4.5, then install dependencies:

```sh
bun install --frozen-lockfile
```

## Commands

- `bun run start` — run `src/main.ts`
- `bun run dev` — run `src/main.ts` with file watching
- `bun run test` — run tests
- `bun run lint` — lint files with Biome
- `bun run fmt` — format files with Biome
- `bun run fmt:check` — check formatting
- `bun run check` — type-check source files and tests
- `bun run dlc check` — validate the lifecycle records under `dlc/`
- `bun run dlc board` — write the briefing to `dlc/board.html`
- `bun run dlc budget --base origin/main` — measure a change against the review budget

Biome uses two-space indentation, single quotes, and a 100-column line width. GitHub Actions runs
formatting, lint, type, test, and lifecycle-record checks on pushes to `main` or `master` and on
pull requests, and measures every pull request against the review budget.

## Development lifecycle

This repository is the workspace where the development-lifecycle skill and its tools are built.
The skill is for work done with an AI agent: the agent works like an independent consultant that
researches, recommends, and builds, while you remain the one who decides what matters and who
verifies the result.

### What to expect

1. **You state a problem.** The agent gathers context on its own, restates the problem, and shows
   you a briefing. You confirm the statement or correct it.
2. **You decide what is hard to undo.** Every choice is rated by what reversing it would take. The
   agent asks you about choices that are costly or impossible to undo, and about matters of intent
   or taste. It decides the cheap ones itself and reports them, and you can overrule any of them.
3. **Work arrives in reviewable slices.** Each pull request stays within the review budget and
   opens with a guide: why it exists, where to look closely, what is safe to skim, and the proof
   that it works.

### The briefing

`bun run dlc board` writes `dlc/board.html`, a single page that needs no server or network. It is
built in layers, so that you can take in the whole of it before the detail of any part.

The page as it opens is the brief, and takes about two minutes to read:

- **The problem and the proposal**: how things go today, with the painful step in red and its
  reason written on it; how big the problem is; how things would go under the proposal, with one
  line on how it works; and the least proven thing the proposal rests on.
- **What is needed from you**: one row per ask, hardest to undo first. A row gives the question,
  the answer recommended, what undoing it would cost, and the reply to type, for example
  `D-001 a`. Pull requests waiting for your review are asks too.
- **What happens next**: who does what, and every pull request charted against the review budget.

Everything else opens on request:

- **Behind each ask**: the recommendation with its main risk, how things would go under each
  option or a sample of what it produces, the options compared on the same criteria, when the
  choice hardens, and one step further in, every risk and what the decision rests on. A choice
  that is cheap to undo shows less than one that is not.
- **Background**: the problem in depth, the decisions already taken with what would reopen each,
  the pull requests one by one with a guide for reviewers, and the sources.

The command reports how many words the open page asks you to read: a yellow flag above 450, and
above 700 a red flag that fails it.

The agent checks a briefing before showing it: it has a fresh reader with no context read the
page and say back what the problem is, what is proposed, what is asked, and where things stand,
and which parts it skipped.

### Decisions are tentative by default

A recorded decision is the current default together with its reasons, not a permanent rule. Each
one lists the assumptions it rests on and the conditions that should reopen it. When those change,
`bun run dlc check` and the board ask you to re-confirm it. Tell the agent to make a decision firm
when it must not drift; only you can lift a firm decision.

A rule in code or documentation that comes from a decision cites it by writing `dlc:` directly
before the decision's ID. When the decision is later replaced, `bun run dlc check` lists every rule
that still cites it.

### The review budget

| Authored lines changed | Standing                                                           |
| :--------------------- | :----------------------------------------------------------------- |
| up to 500              | Within budget                                                      |
| 501 to 1000            | Yellow flag: split it if a seam exists                             |
| above 1000             | Red flag: CI fails until a person adds `large-change-acknowledged` |

Added and deleted lines both count, tests included. Files marked `linguist-generated` in
`.gitattributes`, such as `bun.lock`, do not.

### Records

Lifecycle records are YAML files under `dlc/`: `problems/`, `context/`, `decisions/`, and
`slices/`. Besides text they hold what the board draws: stories as steps of who does what, counted
measures, sample tables, and criteria with a rating per option. Their fields are defined in `src/dlc/records.ts`, and a complete worked example is in
`.agents/skills/development-lifecycle/example`. The agent's instructions for each phase are in the
[development-lifecycle skill](.agents/skills/development-lifecycle/SKILL.md).
