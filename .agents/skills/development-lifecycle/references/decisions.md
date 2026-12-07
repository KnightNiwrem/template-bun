# Deciding with the user

A decision is a choice among real alternatives that differ in a way someone will care about
later. A detail with one sensible answer is not a decision; just do it.

## Rate what undoing each option would take

Rate every option by asking: once the work that depends on this has merged, what would it take to
change it?

| Reversal cost  | Meaning                                                | Typical examples                                                                                                           |
| :------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| `trivial`      | Minutes. A setting or a single line.                   | A default value, a log level, an internal name.                                                                            |
| `cheap`        | One small pull request.                                | A library behind one function, the layout of internal modules.                                                             |
| `costly`       | Days of rework, a migration, or several pull requests. | A database schema with data in it, a framework, a file format customers have mapped.                                       |
| `irreversible` | Cannot be fully undone.                                | A published API or identifier others build on, deleted or transformed data, a message sent, money spent, a secret exposed. |

Cost rises when other people or systems depend on the choice, when data is written in its shape,
and when it leaves the repository. It also rises over time: a schema is cheap to change until the
first row is written. Record that moment in `hardensWhen`, and the slice that triggers it in
`hardensAtSlice`.

## Who decides

The cost that matters is that of the option the work would proceed on: the recommended one.

| Cost at stake                             | Who decides | What you do                                                                                                                                                       |
| :---------------------------------------- | :---------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `costly` or `irreversible`                | The user.   | Record the decision as `open`. Slices that rely on it wait; continue with work that does not.                                                                     |
| `trivial` or `cheap`                      | You.        | Decide, record it as `tentative` with `decidedBy: agent`, and let the board report it.                                                                            |
| `trivial` or `cheap`, but the user's call | The user.   | Record it as `open` with `mustAskBecause`. This covers taste, wording that users will read, spending, priorities, and anything the user has said they care about. |

When a costly choice can be postponed by a step that is cheap to undo, such as a flag, an adapter,
or an interface with one implementation, recommend that step and say which decision it defers.
Keeping a door open is usually worth a little extra code.

## Prepare the decision

- `question`: the question the user is answering, in words someone new to the work would
  understand. It is the line they read on the briefing, so "Which identifier should each exported
  invoice carry?" and not "Identifier strategy". The `title` is the short name used elsewhere.
- Two to four options that are really different. Include "defer" or "do nothing" when it is a real
  option.
- `criteria`: the two to five things that matter in this choice, each a short label. Rate every
  option on every criterion as `strong`, `fair`, or `weak`, with a note of a few words where the
  rating needs one. The criteria are how the user compares options at a glance, so choose ones on
  which the options actually differ.
- For each option: a one-sentence `summary`; `risks` with likelihood and impact; `effort`; and its
  `reversal` cost with what undoing would involve.
- `recommended`, with a one-sentence `rationale` and your `confidence`. Low confidence is
  acceptable; say what would raise it.
- `restsOn`: the context records that, if they turned out false, would change your recommendation.
- `appliesTo`: what the decision covers, stated narrowly, so nobody stretches it later to a case it
  never considered.
- `revisitWhen`: the conditions under which it should be reopened.

## Show it; do not describe it

The user decides from what they can see. A decision that reaches them as paragraphs has not been
prepared, and a picture that makes no point is no better than a paragraph. Every visual exists to
get one thing across; choose the form by what that thing is:

| What the user needs to understand           | Put in the record                                       | Drawn as                                                                               |
| :------------------------------------------ | :------------------------------------------------------ | :------------------------------------------------------------------------------------- |
| How things go today and where it hurts      | `picture` on the problem: a story                       | A swimlane flow: each actor a lane, the painful step in red with its reason            |
| How big the problem is                      | `measures` on the problem                               | A large number, and one mark per unit when it is part of a whole                       |
| How things would go under the proposal      | `proposal` on the problem                               | The same flow under today's, new steps in blue, an actor who is gone as an empty lane  |
| Which decisions matter, and who took them   | Each option's `reversal.cost`, and `decidedBy`          | A map of every decision by what undoing it costs and who decides it                    |
| How things would go under each option       | `today` on the decision and a `picture` on each option  | An explorer: picking an option draws its flow and lights it up in every other view     |
| What an option concretely produces          | `sample` on each option: a few columns and rows         | Small tables side by side                                                              |
| How the options trade off                   | `criteria` and `ratings`, `effort`, `reversal`          | A profile: one lettered marker per option per row, worse to the left, better right     |
| Where the risks sit                         | `risks` with likelihood and impact                      | A numbered list, worst first; from three risks up, a likelihood-by-impact grid too     |
| What the decision stands on                 | `restsOn`                                               | A slab on pillars; a pillar that is no longer true is drawn broken                     |
| When the choice stops being cheap to change | `hardensWhen` and `hardensAtSlice`                      | A timeline with a gate, and a lock on that pull request in the plan                    |
| How the work divides, and what it holds up  | `partOf` on problems; `reliesOn`, `dependsOn` on slices | The problem branching into parts, each part's pull requests as bars against the budget |
| What happens next                           | The states of the slices and the open asks              | A flow of turns between the user and the agent                                         |

A picture draws what the record holds, so its quality is decided when you write the record. An
actor named differently in two steps becomes two lanes. A step a person still has to do, left
out of the proposal, makes the proposal look better than it is. A criterion on which every option
rates the same is a row where nothing moves. A decision's `today` is said as its one-sentence
`says`, since the problem's picture already draws today; write it to stand alone.

Writing a story:

1. **Write `says` first.** It is the one thing the reader should take away, as a short sentence:
   "Totals are retyped by hand every month". If you cannot state the point, you do not have a
   picture yet. For an option, state the trade: "One click replaces retyping, but the largest
   customer times out".
2. **Then tell it in two to six steps**, each saying `who` acts and what it `does`, starting with a
   verb. Include only the steps the point needs. `kind` tells a person or team from one of your own
   systems from something outside your control.
3. **Write `hurts` on the step where the problem is felt**: the reason in a few words, with the
   number when there is one. This is what the eye goes to.
4. **For an option, tell the same story as it would then go.** Keep the `id` of every step that
   stays, so the board can mark what is new and list which pain is gone. Put the option's own
   drawbacks on its steps as `hurts`; the trade-off is then visible in the story itself.

Use a story when options change who does what. Use a sample when they change what someone
receives: a file, a screen, a message. One or the other is usually enough.

Then look at the board and apply one test: could someone who has not read the records say what
each picture shows within a few seconds? If not, the point is unclear or the steps are doing too
much. Fix the record; do not add explanation beside the picture.

Labels inside cards and cells have hard length limits, and sentences have budgets that
`bun run dlc check` reports. When text runs over, the idea usually belongs in a step, a criterion,
or a sample; do not abbreviate it into something cryptic. The check also warns when a decision put
to the user has fewer than two criteria or an option with neither a picture nor a sample.

## Present it

Collect decisions into rounds rather than asking one at a time or unloading twenty. A round is at
most about five items, costliest to undo first.

Show the board, and look at it yourself first: if you would have to read a card to understand it,
the record needs a better picture, sample, or criterion. Each decision is one row on it: the
question, your recommendation, what undoing that would cost, and the reply. The comparison opens
from the row. In the message that accompanies it, write
one or two sentences on where things stand, then one line per waiting item with your recommendation
and the reply that answers it. Do not restate in chat what the board shows.

When the session can only show text, use this compact form for each item:

```text
D-001  Identifier in exported invoices            [####] cannot be undone
  Recommend a) Printed invoice number: customers already rely on it
            b) Internal database ID: reveals our volume
            c) New export-only ID: a third identifier to explain
  Holds up S-003. Reply "D-001 a".
```

When the session offers a structured way to ask a multiple-choice question, use it for the choice
itself and still share the board for the comparison.

## Record the answer

- Set `status: tentative`, `chosen`, `decidedBy: user`, `decidedOn`, and the `rationale` in the
  user's own reasoning where they gave it.
- If the user chooses something that was not offered, add it as an option first, then choose it.
- Mark a decision `firm` only when the user says it must not drift, and record why in
  `firmBecause`. Tentative is the default.

## Past decisions are defaults, not laws

Most decisions are the best choice given what was known that day. Treated as permanent rules, they
quietly constrain work their authors never imagined. Handle them as follows.

**Reading a decision.** A `tentative` decision is the current default together with its reasons.
Follow it while the reasons hold, and do not reopen it without cause. Before relying on it, check
three things: that `appliesTo` actually covers your case, that the records in `restsOn` are still
true, and that no `revisitWhen` condition has occurred.

**When it no longer fits.** Do not follow it silently and do not override it silently. Record a new
decision that names the old one, says what has changed, and offers keeping it as one of the options.
Rate the reversal cost as it is now, counting what has since been built on the old choice. If that
is cheap, decide and supersede; if it is costly, ask the user.

**Firm decisions and constraints.** These bind. Only the user lifts a firm decision. If one stands
between the user and a clearly better solution, tell them what keeping it costs, and keep working
within it until they answer.

**Rules without a source.** A rule in code, documentation, or instructions that cites no record
and gives no reason is a default of unknown origin. Look for where it came from in the history and
the records. If nothing explains it and it is in the way, raise it with the user; neither obey it
blindly nor break it quietly.

**Writing a rule down.** When a decision becomes a rule elsewhere, such as a comment, a lint rule,
a line in `AGENTS.md`, or a test name, cite the decision next to it by writing `dlc:` directly
followed by the decision's ID. The rule then keeps the decision's standing: when the decision is
superseded or retired, `bun run dlc check` lists every rule that cites it.

**When the ground moves.** When you learn that an assumption is false, set that context record to
`invalidated` and note what you observed. `bun run dlc check` and the board then list each decision
that rested on it for re-confirmation. Before you show it, set that decision's `recommended` and
`rationale` to what you would advise now, and leave `chosen` as it stands until the user answers.
The board then says what is no longer true, what was chosen, and what you recommend in its place.
If you would keep the choice, say why it still holds.

**Before a choice hardens.** Before starting the slice named in a decision's `hardensAtSlice`,
confirm the decision with the user once more. The board marks this point in the plan as the last
cheap moment to change it.
