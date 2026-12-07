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

- Two to four options that are really different. Include "defer" or "do nothing" when it is a real
  option.
- For each option: a one-sentence summary; at most three gains and three costs; risks with
  likelihood and impact; effort; and its reversal cost with what undoing would involve.
- `recommended`, with a `rationale` and your `confidence`. Low confidence is acceptable; say what
  would raise it.
- `restsOn`: the context records that, if they turned out false, would change your recommendation.
- `appliesTo`: what the decision covers, stated narrowly, so nobody stretches it later to a case it
  never considered.
- `revisitWhen`: the conditions under which it should be reopened.

## Present it

Collect decisions into rounds rather than asking one at a time or unloading twenty. A round is at
most about five items, costliest to undo first.

Show the board. In the message that accompanies it, write one or two sentences on where things
stand, then one line per waiting item with your recommendation and the reply that answers it. If a
decision needs more than a few lines of explanation in chat, the explanation belongs in the record,
where the board lays it out.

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
that rested on it for re-confirmation.

**Before a choice hardens.** Before starting the slice named in a decision's `hardensAtSlice`,
confirm the decision with the user once more. The board marks this point in the plan as the last
cheap moment to change it.
