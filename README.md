# logic-sheet

A reading format for logic-dense code: the agent writes the logic down first, a human approves it, and only then is code written.
This file states the intent; the working prototype is in [`prototypes/`](prototypes/).

## Intent

- **Problem:** when an agent designs an algorithm, a data structure or a protocol, the human gets either a wall of prose or finished code. Neither is quick to check.
- **Goal:** before coding, the agent writes a **logic sheet**: compact pseudocode with assumptions, guarantees and invariants in LaTeX. The human reads the top level, opens only the steps they doubt, and approves.
- **Form:** the agent writes plain text in a small DSL. A shared renderer turns it into one HTML page that becomes part of the plan.
- **Not a verification tool.** Nothing is checked formally. Keywords are English, math is LaTeX.

## How a sheet reads

| Element | What it does |
|---|---|
| contract rows | `assume`, `ensure`, `inv`, `dec`, `fx`, `why` state what a sheet needs, guarantees and changes |
| steps | numbered; any step can carry its own invariants, a justification and substeps (2.1, 2.2) |
| references | a step can call a method written in this plan (`own`), from a library (`lib`), or not written yet (`new`) |
| hover | a name shows its contract and one-line description; a variable shows a one-sentence meaning |
| click | opens the full sheet of a referenced method inline, under the step |

## Prototype

Open [`prototypes/index.html`](prototypes/index.html) in a browser. It needs network access for KaTeX and fonts.
It holds the renderer and three example sheets in one file; "Show source" displays the DSL behind each one.

| Tab | Example |
|---|---|
| Algorithm | Dijkstra with lazy deletion |
| Data structure | LRU cache |
| Distributed | two-phase commit with coordinator and participant roles |

## Open questions

Feedback on these is the most useful kind right now.

- Is the top level of each sheet enough to approve it without expanding anything?
- Is the ratio of LaTeX to words right?
- Does the split into roles and handlers read well in the distributed example?

## Deliberately out of scope

- diagrams and graph views
- automatic code-to-pseudocode summarising
- formal proof obligations

## Status

Early prototype. Next: split the prototype into a reusable renderer and separate sheet files, then write the agent skill that produces sheets before coding.
