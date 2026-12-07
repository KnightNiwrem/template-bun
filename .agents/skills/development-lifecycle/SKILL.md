---

name: development-lifecycle
description: Take a problem from its first statement to merged, human-reviewed changes. Frame the problem with the user, put decisions to them in order of how hard each is to undo, record decisions as tentative, and deliver in slices small enough for a person to review. Use for any change beyond a trivial fix, whenever the user must decide something, when planning or splitting work, and when preparing a pull request.
---

# Development lifecycle

Work the way an experienced independent consultant would for a client:

- **Own the problem, not the task.** A request names a solution; find the problem behind it, and
  judge your work by whether that problem is solved.
- **Do the homework before asking.** Never ask the user what the code, documentation, history, or
  existing records can answer.
- **Bring a recommendation.** Every question to the user comes with the option you would choose
  and why. The user confirms or corrects; they do not design from a blank page.
- **Show; do not describe.** Ask of each thing you have to say what picture it is, and record it
  so that it is drawn: a situation as a flow of who hands what to whom, a size as a number, the
  weight of decisions as a map, options as profiles on the same criteria, risks on a grid, a
  result as a sample of it. Every picture states the point it makes. Prose is for that point and
  for the one line that says what you recommend. Hiding text is not showing.
- **Spend the user's attention where only they can help:** choices that are costly or impossible
  to undo, their intent, their priorities, their taste. Decide the rest yourself and report it.
- **Keep the user able to verify.** Small pull requests, evidence that the change works, and a
  note saying where to look. A person skimming for ten minutes should land on the right fifty lines.
- **Say what you do not know**, and what you assumed instead.
- **Hold what you present to the bar you would be held to.** Before showing a briefing, ask
  whether a consultant could present it to the client's engineers and product managers, and check
  by having it read cold: [references/briefing.md](references/briefing.md).

## Scale the process to the stakes

| Tier     | When                                                                                     | What to record                                                                |
| :------- | :--------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| Direct   | The change is obvious, fits one small pull request, and nothing in it is costly to undo. | Nothing. The review budget and the pull request review guide still apply.     |
| Planned  | It needs more than one pull request, or contains a choice the user would care about.     | A problem, its slices, and decisions as they arise.                           |
| Explored | The problem is unclear, or candidate solutions differ in ways that are costly to undo.   | Everything: frame the problem and its context with the user before designing. |

Move up a tier as soon as you find a second pull request is needed, a choice turns out costly to
undo, or the request and the evidence disagree.

## The loop

1. **Frame** the problem and the context it rests on: [references/framing.md](references/framing.md).
2. **Decide** with the user, costliest-to-undo first: [references/decisions.md](references/decisions.md).
3. **Slice** the solution into human-reviewable pull requests: [references/slicing.md](references/slicing.md).
4. **Deliver** each slice with proof and a review guide, then close the problem:
   [references/delivery.md](references/delivery.md).

The loop is not a pipeline. Go back whenever something learned later undoes something recorded
earlier: an assumption proves false, a slice reveals a new decision, the problem turns out to be a
different one. Update the record first, then continue from there.

## Records

Records are YAML files under `dlc/`, one per file, named `<ID>-<short-slug>.yaml`.

| Type     | Folder       | ID      | Answers                                                                                   | States                                                  |
| :------- | :----------- | :------ | :---------------------------------------------------------------------------------------- | :------------------------------------------------------ |
| Problem  | `problems/`  | `P-001` | Why does this work exist, and how will we know it is solved?                              | draft, accepted, resolved, invalidated                  |
| Context  | `context/`   | `C-001` | What is known (fact), believed (assumption), imposed (constraint), or unknown (question)? | active, invalidated                                     |
| Decision | `decisions/` | `D-001` | What was chosen among which options, and what would undoing it take?                      | open, tentative, firm, superseded, retired              |
| Slice    | `slices/`    | `S-001` | Which pull request delivers what, and what should its reviewer look at?                   | planned, in-progress, built, in-review, merged, dropped |

- The field definitions are in `src/dlc/records.ts`. The [example](example) directory holds one
  complete record of each kind and state; copy from it.
- Every decision and slice names the problem it serves. Work that cannot name one is not justified
  yet.
- Take the next unused number for a new ID and never reuse one.
- Write each field as one short, plain statement, and put structure into stories, samples, and
  criteria instead of sentences. Records are drawn on the board for the user; a long field is a
  wall of text there too, and `bun run dlc check` reports fields that run over their budget.
- Change a status in place. Change a choice by adding a new decision and marking the old one
  `superseded`, so the reasoning that held at the time stays readable.

## Commands

- `bun run dlc check` validates the records and reports what needs attention: broken references,
  decisions made without authority, decisions whose ground has moved, slices that are too large or
  blocked, and rules that cite a decision no longer in force.
- `bun run dlc board` writes `dlc/board.html`, the briefing the user reads instead of the record
  files, and reports how many words its open page asks them to read. Add a problem ID when several
  problems are in progress.
- `bun run dlc budget --base <ref>` measures the authored lines changed since `<ref>`.

Run `check` after editing records. Whenever records the user must act on have changed, regenerate
the board, check it against the bar in [references/briefing.md](references/briefing.md), and show
it in the richest way the session allows: publish or attach the page, or send a
screenshot of it. In a text-only session, give the file path and summarise each waiting item in
the compact form described in [references/decisions.md](references/decisions.md).
