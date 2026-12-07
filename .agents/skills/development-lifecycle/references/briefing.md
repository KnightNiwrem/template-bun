# Holding a briefing to a consultant's bar

The board is a briefing. Before you show it, ask the question that decides whether it is ready:

> Would an independent consultant be comfortable presenting this page to the client's engineers
> and product managers, to explain their understanding and their plan?

A page can be accurate, complete, and tidy and still fail this. It fails when it reads as your
working records instead of something prepared for the people in the room.

## What the bar means

- **The answer comes first.** A reader who stops after the first screen knows the problem, what
  you propose, what you need from them, and where the work stands.
- **It is drawn, not written.** What is a sequence, a relationship, a size, a trade-off, or a
  moment in time is shown as the picture it is: who hands work to whom, which decisions are heavy,
  where an option gives ground, where a risk sits. Folding a paragraph away does not turn it into
  understanding. Prose is for the one line a picture cannot say: the point it makes.
- **It is light to read.** A page can show every fact and still fail its reader by being a slab of
  text. The open page holds only the brief; everything behind it opens on request. See
  [The reading budget](#the-reading-budget).
- **There is a proposal.** The page says what will be built and shows how things would then go,
  set against how they go today, and how it works underneath for those who will build and review
  it. A problem followed directly by decisions and tasks is not a briefing; `proposal` and
  `mechanism` on the problem are what fill that gap. Every word the page leans on is defined
  where it first appears.
- **The state of the work is said once and adds up.** Written, opened, and merged are different
  things; say which. Counts that appear in two places agree.
- **Asks are plain and in proportion.** Each ask says what you recommend and what waits on it. A
  choice that is cheap to undo gets a small space; one that cannot be undone gets the room it
  needs.
- **The plan says what happens next.** Who does what, in what order, and what the reader will be
  asked to review, in pull requests they would actually want to receive. Nobody is asked to
  review code that a later pull request deletes.
- **It is written for the reader.** Their words, not the method's. Identifiers are there to reply
  with, not to be decoded. Nothing is said twice.
- **Nothing is there for the method's sake.** For each box, tile, chart, and line, ask what the
  reader would lose if it were removed. An element that mirrors a stage or a kind of record, or
  that reports a state with nothing to act on, such as a problem that is already confirmed, loses
  them nothing and should not be on the page.
- **It is candid.** What is not yet proven is stated near the top, not left in a table cell.

## The reading budget

The briefing is built in layers so that a newcomer can take in the whole of it before the detail
of any part:

| Layer                       | What it holds                                                                                                                                                                            |
| :-------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The open page               | The problem as a before and after with its size, one line on how the proposal works, the least proven assumption, one row per ask, what happens next, and the size of every pull request |
| Behind each ask             | The recommendation with its main risk, what the options look like, how they compare, and how to answer; for a pull request to review, where to look                                      |
| Behind that, and background | Every risk, what a decision rests on, the problem in depth, decisions already taken, the pull requests one by one, and sources                                                           |

`bun run dlc board` counts the words of running text on the open page and reports them the way
`budget` reports changed lines. Labels inside pictures are counted apart and reported without a
limit: they are found by where they sit, and whether a picture is crowded is for a cold reader
to say.

| Words on the open page | Standing                                                    |
| :--------------------- | :---------------------------------------------------------- |
| up to 450              | Within budget: about two minutes to read                    |
| 451 to 700             | Yellow flag: heavy; fold or cut what a newcomer needs least |
| above 700              | Red flag: a wall of text; the command fails                 |

The page decides what is folded, so the count is driven by the records. To bring it down:

- **Ask less at once.** Each ask is a row. Put the choices that are hardest to undo in this round
  and leave the rest for the next.
- **Shorten what is drawn.** A story of six steps with a reason on each is a paragraph in boxes.
  Keep the steps that change between today and the proposal.
- **Say it once.** A fact that sits in a title, a step, and a measure is counted three times and
  read three times.

Do not get under the budget by moving something the reader needs in order to answer into a fold.
A row must be answerable on its own by someone who agrees with you.

## Check before you show

Do this every time records the user must act on have changed, and before every first showing.

1. Run `bun run dlc check` and clear its findings. It warns about a problem with no picture of
   today or no proposal, decisions that would be described instead of shown, and text that is too
   long to scan. Run `bun run dlc board` and bring the open page within the reading budget.
2. Write down, in a line each, what you intend the reader to take away: the problem and who has
   it, the proposal, what is asked of them and what waits, and where the work stands.
3. Generate the board and **read it cold**. When the session can start a fresh reader that has
   none of your context, give it only the page and ask it, as a product manager or an engineer
   hearing this for the first time, to say those four things back, how long each took to find,
   which blocks it read and which it skipped, whether each ask could be answered from its row
   alone, whether it would accept this as a consultant's briefing, and what it had to read twice.
   Ask it to go picture by picture: what each told it, whether it got that from the shape or only
   from the labels, and whether the picture earns its place.
   Give it a screenshot of the page as it opens, and of one or two rows opened. Use one
   reader per audience when both will be in the room. When you cannot start one, look at a
   screenshot of the whole page yourself, top to bottom, before rereading your own records.
4. Compare what came back with what you wrote down. Every difference is a defect in the records,
   not in the reader.
5. Fix the records, regenerate, and read cold again. Stop when a cold reader gets all four within
   about a minute and would accept the briefing. If three rounds have not got there, show it and
   say plainly what is still weak.

## What cold reads usually find

| Finding                                                | Usual cause in the records                                                          |
| :----------------------------------------------------- | :---------------------------------------------------------------------------------- |
| "I could not tell what is being built"                 | No `proposal`, or one that names the solution without showing it                    |
| "A small choice takes up half the page"                | A cheap decision given pictures for every option                                    |
| "I do not know what waits on my answer"                | Slices do not name the decision in `reliesOn`                                       |
| "The same thing is said three times"                   | A statement copied into titles, criteria, and risks                                 |
| "I had to decode it"                                   | Method words and identifiers in titles and statements                               |
| "The numbers do not add up"                            | Stale text in a record after a later change                                         |
| "The evidence is about the consultant, not us"         | Measures taken from this piece of work instead of from the problem                  |
| "I am asked to review things that no longer exist"     | Slices that follow your working history instead of the finished code                |
| "Where is the catch?"                                  | An assumption left without a confidence or a way to check it                        |
| "Is the code written or not?"                          | Slices left `in-progress` when they are `built` and not yet opened                  |
| "This question has no options and no reason"           | A `question` that should be an assumption, or one with no `because`                 |
| "The biggest risk has no step in the plan"             | An assumption with low confidence and no slice that checks it                       |
| "You ask me to confirm what you have already built on" | Work started before the problem was confirmed; say so, and what a correction costs  |
| "The proof comes last"                                 | The step that checks the weakest assumption sits after the work it would change     |
| "This card tells me nothing"                           | An element drawn because the method has that stage, not because the reader needs it |
| "It is a wall of text" or "I skipped that block"       | Too many asks in one round, long stories, or the same fact in several records       |
| "The picture says nothing the labels do not"           | A story whose steps all belong to one actor, or criteria on which options tie       |
| "I could not tell what the picture is for"             | A story with no `says`, or a `says` that names a topic instead of making a point    |
| "I could not answer from the row"                      | A decision's `question` that is a label, or a question with no `because`            |
| "It says something changed, but not what"              | The context was not marked `invalidated`, or `recommended` still names the old pick |
| "What happens if I do not answer?"                     | A question with no `assumedMeanwhile`                                               |

## Cut the review stack from the finished code

Your working history is not what a reviewer should read. When work has been reshaped along the
way, plan the slices as the pull requests a reviewer would want: each a coherent part of the
finished result, in an order that merges, within the review budget. Record those as the slices,
and open them once the user has agreed the direction.
