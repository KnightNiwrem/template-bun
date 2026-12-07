# Slicing work for human review

A slice is one pull request that a person can review in a single sitting and that can merge on its
own. Left unsliced, a solution arrives as one large change that nobody can check, and review falls
to automation alone.

## The review budget

Count authored lines changed: added plus deleted, tests included, generated files excluded.

| Authored lines changed | Standing      | What to do                                                                   |
| :--------------------- | :------------ | :--------------------------------------------------------------------------- |
| up to 500              | Within budget | Aim for 200 to 400.                                                          |
| 501 to 1000            | Yellow flag   | Split if any seam exists. If none does, say why in the pull request.         |
| above 1000             | Red flag      | Split. CI fails until a human applies the `large-change-acknowledged` label. |

A file counts as generated when `.gitattributes` marks it `linguist-generated`, as it does for
`bun.lock`. Mark lockfiles, snapshots, and generated code there; never mark authored code.

## What makes a good slice

- **One purpose**, stated as an outcome: what is observably true once it merges.
- **Leaves the main branch working.** Tests pass, and nothing half-built is reachable by users. Hide
  it behind a flag or leave it unused until a later slice wires it in.
- **Understandable alone.** The reviewer should not need the other slices open to judge this one.
- **Says where to look.** One to three places where a reviewer's judgment matters most, and what
  can be skimmed.
- **Names its proof**: the evidence that will show the outcome holds.

## Seams to cut along

- **Refactor first, change behaviour second.** Never both in one slice.
- **Mechanical changes alone.** Renames, moves, formatting, and codemods go in their own slice,
  labelled as mechanical, with the command that reproduces them.
- **Contract first.** Types, interfaces, or schema in one slice; each implementation after.
- **Thin path first.** One case working end to end, then widen it case by case.
- **Expand, migrate, contract** for data and interfaces: add the new form beside the old, move
  users across, remove the old. Each step is a slice, and removal comes last.
- **Pin before changing.** Tests that capture current behaviour go in before a risky rewrite.
- **Dependencies and generated output apart** from the code that uses them.
- **Ship dark, enable last.** Build behind a flag; the final slice only turns it on, which makes
  the riskiest step also the smallest and the easiest to revert.

Do not split along lines that cannot stand alone, such as "the first half of the files", and do not
gather leftovers into a slice with no single purpose.

## Order the slices

1. Start with whatever tests the riskiest assumption cheaply. Learning early is worth more than
   visible progress.
2. Put steps that are costly or impossible to undo as late as the plan allows, each after the
   decision behind it has been confirmed.
3. A slice that relies on an open decision cannot start. Reorder so that unblocked work proceeds
   while the user answers.

## Record the plan

Write one slice record per pull request: `outcome`, `dependsOn`, `reliesOn`, an honest
`estimatedLines`, `risk`, `reviewFocus`, `skimSafe`, and `proof`. Split any slice estimated above
500 lines now, while splitting is free. Then run `bun run dlc check` and show the board: the plan
appears as a ladder of slices drawn against the budget, with the points where decisions harden.

## While building

- Measure with `bun run dlc budget --base <ref>` when the slice is about half built and again
  before pushing. The working tree is measured, so an overrun shows before anything is committed.
- If the slice is heading over budget, stop and split at the nearest seam. Splitting after the fact
  is harder, though still better than sending the large change.
- Work discovered along the way, such as a bug or a refactor that is needed first, becomes its own
  slice before or after this one. It does not ride along.
- Update the slice record when the plan changes, so the board keeps matching reality.
