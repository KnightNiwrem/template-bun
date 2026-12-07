# Project instructions

- Follow software engineering principles: keep responsibilities cohesive, dependencies explicit, and
  interfaces small. Prefer simple designs over speculative abstractions; share code when it
  represents shared knowledge, not merely similar syntax.
- Always use meaningful names that accurately express domain concepts, responsibilities, and
  behavior. Human readability is a top priority. Names also carry semantics that LLMs use to infer
  intent and relationships, so treat them as contracts. Use consistent vocabulary, include units or
  state when relevant, and rename identifiers when their meaning changes.
- Make types, invariants, side effects, and error handling explicit. Validate external input at
  boundaries; do not hide problems with unchecked assertions or suppressions.
- Keep changes scoped to the task and preserve unrelated work. Test observable behavior and relevant
  edge cases, and update documentation when behavior or workflows change.
- Follow repository configuration and existing conventions for Bun tooling, Biome, formatting, linting,
  and type checking. Run checks appropriate to the change and report failures or checks not run.
- For code-quality reviews and refactoring, use the
  [code-quality skill](.agents/skills/code-quality/SKILL.md).
- For any change beyond a trivial fix, follow the
  [development-lifecycle skill](.agents/skills/development-lifecycle/SKILL.md): frame the problem
  with the user, put decisions to them in order of how hard each is to undo, and deliver in slices a
  person can review.
- Treat decisions recorded under `dlc/decisions` as tentative defaults unless their status is
  `firm`. When one no longer fits the work, raise it as a new decision; do not follow it or override
  it silently. Only the user decides choices that are costly or impossible to undo.
- Keep every pull request within the review budget: a yellow flag above 500 authored lines changed
  and a red flag above 1000, generated files excluded. Measure with `bun run dlc budget`.

## Completion

For implementation tasks, complete the requested behavior and bring changed code to the engineering
standards above before handing it back. Correctness, readable structure, semantically accurate
names, and appropriate validation are completion requirements. Resolve concrete shortcomings within
scope without waiting for another request. Stop when these requirements are met or a specific
blocker needs user input; continue independent, authorized work when only part of the task is
blocked.

Rerun checks whose results may have changed. Broaden validation when the change's impact or a
remaining uncertainty warrants it. Once relevant checks pass and the completion requirements are
met, finish.

## Content placement

Write prose and comments for the destination's readers and purpose. Include only information that
helps them understand, decide, or act. Explain current constraints directly; omit content that
merely recounts the change conversation or reassures its participants.

- README: Help users understand the project, its current capabilities, and how to use it; help
  contributors get started. Future-facing content should be limited to concise descriptions of
  intended capabilities or improvements useful to those readers. Keep implementation plans, task
  breakdowns, and agent execution instructions elsewhere.
- Code and comments: Communicate current intent, behavior, contracts, and constraints. Explain
  relevant design choices through their present rationale. Keep experiment logs, abandoned
  approaches, and change narratives elsewhere unless the historical detail is essential to
  understanding the current code.
- AGENTS.md: Include durable instructions an agent needs in every fresh session within its scope.
  Put instructions needed only for particular tasks or workflows in skills; retain only the minimal
  routing guidance needed to find and invoke them.
- PRs, commits, and decision records: Preserve relevant change context, alternatives considered, and
  decision history.
