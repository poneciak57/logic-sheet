---
name: logic-view
description: Before implementing a logic-dense algorithm, data structure, protocol, or concurrent system, write and render a logic view for the owner to review. Also use when explicitly invoked as logic-view.
---

# Logic view

Before code or tests, read `references/dsl.md` and the closest example in `examples/`. The rules below help a reader who knows basic data structures and roughly 90% of the notation quickly understand difficult logic in Lamport's spirit, with enough detail to follow and no wall of text. Use examples for density; follow the shape and step rules below.

## Write

- Each `own` view has a signature and short `doc:` purpose. Include cost (state unknown bounds), assumptions, and steps as needed; share assumptions in the parent. Nest only logic-checking details.
- Put preconditions in `assume:` and postconditions in `ensure:`/`fx:`. A view that changes or returns something has `ensure:` stating its result or structural change; constructors state the initial structure. `fx:` adds only caller-visible structure effects beyond `ensure:`, not incidental movement. Purpose, result, and mechanism are distinct.
- Mark views `own`, `lib`, or `new`. For `lib`, state relied-on behavior. Clarify call assumptions in its view or at the call.
- Every variable has a `var:` meaning shown on hover. `state:` names stored data; layout rules and other relations go in `inv:`.
- Keep assumptions affecting logic or cost short. A step summarizes one abstract action, without transcribing field or branch updates. Calls, returns, mutations, and index repairs take separate steps. Split sequences joined by `and`, `then`, or semicolons, including those in examples.
- State each fact once; the member list shows the API. Add a helpful reason in one short `why:` sentence behind a marker.
- Write in the conversation language; use precise LaTeX. Use abstract data and errors; omit programming-language names, library types, exception names, and file names. One short sentence per row; no paragraphs in `assume`, `ensure`, `doc`, or steps.

Before rendering, check docs and results, variable meanings, actions per step, and short rows. Follow the DSL.

Save the `.view` beside the task plan, or in `logic-view/` at the project root if there is no plan location. Do not commit.

## Render and review

Render the actual view path; `skill_dir` is the folder containing this `SKILL.md`:

```sh
node "<skill_dir>/scripts/render.mjs" "<task .view>"
```

Fix errors and warnings; disclose any intentional warning. Report the HTML path and 3–5 least-certain points. Wait for the owner's explicit approval before implementation, even if asked to design and implement, unless the task explicitly waives the wait. If the owner gives feedback, revise and render again, name the changed steps, and wait for review. After approval, implement from the view; if implementation requires a logic change, update the view, explain it, and get approval first.
