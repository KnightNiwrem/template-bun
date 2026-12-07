# Delivering a slice and closing the problem

## Before starting

- Every decision in the slice's `reliesOn` is answered. If one is still `open`, work on another
  slice.
- If a decision names this slice in `hardensAtSlice`, confirm it with the user first.
- Set the slice to `in-progress`.

## Build and verify

Build only what the slice's outcome needs.

Verify by running the change, not only its tests. Exercise the behaviour the way a user or caller
would, and keep what you see as evidence: the command and its result, a screenshot, a before and
after. Tests that pass show the tests pass; the reviewer needs to know the outcome holds.

If a check still fails after three attempts to fix the cause, stop and bring the user in with what
you tried and what you observed. Never weaken, skip, or delete a test to get a pass.

## Hand it to a reviewer

Measure the change with `bun run dlc budget --base <ref>` and split if it is over budget.

Open the pull request using `.github/pull_request_template.md`. Its sections make up a review
guide whose purpose is that a person with ten minutes spends them on the right lines:

- **Why**: the problem ID and one sentence on what this slice contributes to it.
- **What changed**: at most three points.
- **Look closely at**: one to three places, each as `path:line` with the question the reviewer
  should ask there.
- **Safe to skim**: what is mechanical, generated, or routine.
- **Decisions made here**: each choice you took while building, with its ID and reversal cost, so
  the reviewer can overrule it while that is still cheap.
- **Proof**: what you ran and what it showed. State plainly what you did not verify.
- **Size**: the output of `bun run dlc budget --format markdown`.

When the code is written but the pull request is not yet open, set the slice to `built`. Once it
is open, set the slice to `in-review` and record the pull request in `pullRequest`. When it merges, set it
to `merged`.

Fix review feedback within the slice when the fix is small. Larger feedback becomes a new slice
rather than swelling this one past the budget.

## Closing the problem

When the last slice has merged, return to the problem's `successSignals`:

- **Observable now.** Show the evidence and propose `resolved`. The user confirms.
- **Observable only later.** Say when and how it will be checked, and leave the problem `accepted`.
- **Not met.** Say so. Either the solution fell short, which calls for further slices, or the
  problem was misread, which calls for reframing.

Then look back over the work once:

- Did any `revisitWhen` condition of a decision occur? Raise it.
- Did anything you assumed turn out false? Set that context to `invalidated`.
- Did you notice problems outside this one's scope? Propose each as a `draft` problem rather than
  fixing it unasked.
