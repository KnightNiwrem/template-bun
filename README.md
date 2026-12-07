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

`bun run dlc board` writes `dlc/board.html`, a single page that needs no server, network, or
script. It is drawn more than written, and built in layers, so that you can take in the whole of
it before the detail of any part.

The page as it opens is the brief:

- **The problem and the proposal** as two swimlane flows, today above proposed. Each actor is a
  lane and a line follows the work between them, so who hands what to whom is the shape of the
  picture. The step that hurts is red with its reason written in it, and a dot travelling the line
  stays there. Between the flows is how big the problem is, as counted marks.
- **Every decision on one map**: what undoing it would cost from left to right, who decides it
  from top to bottom. The ones waiting for you are numbered; the ones the agent took are dots in
  the only area it may decide in.
- **What is needed from you**: one row per ask, hardest to undo first, with the question, the
  recommendation, and the reply to type, for example `D-001 a`.
- **The plan**: what happens next as a flow of turns between you and the agent, then the problem
  branching into its parts, with each part's pull requests in merge order as bars against the
  review budget, a numbered gate on those that wait for an answer, and a lock where choices
  harden.

A row opens to the decision as pictures that follow one pick:

- **An explorer.** Pick an option to see how things would go under it, what it takes, and the
  reply that chooses it.
- **A trade-off profile.** Every option is a lettered marker on each criterion, worse to the left
  and better to the right, so where an option gives ground is where its marker sits apart.
- **The risks**, worst first, with what would be done about each; from three risks up they are
  also plotted on a grid of how likely against how bad.
- **What it stands on**, as a slab on pillars. When an assumption has turned out false, its
  pillar is drawn broken, and that is why the decision is back in front of you.

Background, folded: the problem in depth, decisions already taken with what would reopen each,
the pull requests one by one with a guide for reviewers, and the sources.

The command reports how many words of running text the open page asks you to read: a yellow flag
above 450, and above 700 a red flag that fails it. Labels inside pictures are counted apart.

The agent checks a briefing before showing it: it has a fresh reader with no context read the
page and say back what the problem is, what is proposed, what is asked, and where things stand,
and go picture by picture saying what each one told them.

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
measures, sample tables, criteria with a rating per option, and risks with a likelihood and an impact. Their fields are defined in `src/dlc/records.ts`, and a complete worked example is in
`.agents/skills/development-lifecycle/example`. The agent's instructions for each phase are in the
[development-lifecycle skill](.agents/skills/development-lifecycle/SKILL.md).
