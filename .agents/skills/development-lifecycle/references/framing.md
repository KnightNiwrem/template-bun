# Framing the problem

Framing ends when the user recognises the problem statement as theirs and nothing unknown still
blocks the design of a solution. Its output is an accepted problem record and the context records
it rests on.

## 1. Turn the request into a problem

A request usually names a solution ("add CSV export"). Ask what it is a solution to: who is
struggling, in which situation, and how anyone knows. Keep the requested solution as one option
for later; do not let it stand in for the problem.

One statement holds one problem. When a request contains several, write each as its own problem
and link them with `partOf` to a parent that states only what they have in common. The board draws
the family as a tree.

## 2. Gather context yourself

Before asking anything, read what can be read:

- The code, tests, documentation, and history around the affected area.
- Existing `dlc/` records. Has this problem, or one next to it, been framed before? Which
  decisions in force touch this area, and are they tentative or firm? Which constraints apply?
- Whatever the user pointed at: tickets, logs, documents, conversations.

If the work continues an existing problem, extend that record instead of opening a new one.

## 3. Sort what you learned

Record only what the work will rest on. This is not a tour of the codebase.

| Kind       | Use it for                                   | Must include                                           |
| :--------- | :------------------------------------------- | :----------------------------------------------------- |
| fact       | Something you observed.                      | `source`: where anyone can observe it again.           |
| assumption | Something you believe but did not verify.    | `confidence`, and `verifyBy`: how it could be checked. |
| constraint | A requirement imposed from outside the work. | `source`: who imposes it.                              |
| question   | Something only a person can tell you.        | `askedOf`: who can answer.                             |

Give a question `because`, what the answer changes, and `assumedMeanwhile`, what you will proceed
on until it is answered. Without them the person asked cannot tell why it matters or whether the
work is stalled.

Prefer an assumption to a question. "I am assuming customers import CSV, because the three tickets
that name a tool all name one that does" costs the user a glance to confirm or correct. An open
question costs them an essay. Ask an open question only when there is no sensible guess or a
wrong guess would be costly.

## 4. Draft the problem

- `statement`: who has which difficulty in which situation. No solution in it.
- `picture`: the story of how things go today, in a few steps of who does what, with `hurts` on
  the step where the problem is felt. Its `says` states the problem as the user would recognise
  it. This is the fastest way for the user to spot a misunderstanding; see "Writing a story" in
  [decisions.md](decisions.md).
- `proposal`: once you have one, the story of how things would go when the problem is solved.
  The briefing sets it under today's story, marks what is new, and lists the pain it ends. A
  problem with work under it and no proposal cannot be briefed, and `bun run dlc check` says so.
- `mechanism`: when the proposal needs explaining to the people who will build or review it, the
  story of how it works underneath, with the components as the actors. Define here any word the
  briefing leans on, such as the name of a tool.
- `measures`: up to three counted facts that show how big the problem is, such as 14 of 40 recent
  support tickets. Count what you can about the problem itself, not about your own work on it; a number the
  user can check is worth more than an adjective.
- `evidence`: what shows the problem is real. If this is empty, say so; it is a finding.
- `desiredOutcome`: a state of the world, not a feature.
- `successSignals`: what someone could observe once it is solved. "The feature exists" is not one.
- `nonGoals`: what a reasonable person might expect this to cover and it will not.
- `revisitWhen`: what would make this the wrong problem to be solving.

Leave `status` as `draft`. Only the user accepts a problem.

## 5. Confirm with the user

Show the board. Draft problems appear there in one table to confirm, a reply per problem, with
the picture of today, the questions only the user can answer, and the assumptions to correct.

Keep a round to what the user can answer in a few minutes: at most about five items, the most
consequential first. Do further rounds as answers raise new questions, and stop when another round
would not change the design.

## 6. Record the answers

- An answered question becomes a fact or a constraint, with the user and the date as its source.
- A corrected assumption is rewritten, or set to `invalidated` if decisions already rest on it.
- When the user confirms the statement, set the problem to `accepted`.

## Problems are tentative too

A problem statement is the best current reading of a situation. When evidence later contradicts
it, set it to `invalidated`, tell the user what changed, and frame the problem that is actually
there. `bun run dlc check` then lists the decisions and slices that were justified by it.
