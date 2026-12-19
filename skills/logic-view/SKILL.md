---
name: logic-view
description: Before implementing a logic-dense algorithm, data structure, protocol, or concurrent system, write and render a logic view for the owner to review. Also use when explicitly invoked as logic-view.
---

# Logic view

Before code or tests, read `references/dsl.md` and the closest example in `examples/`. These rules help readers who know basic data structures and roughly 90% of notation quickly understand difficult logic in Lamport's spirit: enough to follow, without a wall of text. Examples set density; rules below set shape and steps.

## Write

- Each `own` view has signature, cost (state unknown bounds), and one short `doc:` purpose. Add only needed assumptions and steps; cover requested behavior and essential helpers, avoiding extra API or machinery.
- `doc:` states purpose, `ensure:` result, and steps mechanism. Changing or returning views need `ensure:`; constructors state initial structure. `assume:` holds preconditions. Share common assumptions and effects in the parent. `fx:` adds only caller-visible structure effects beyond `ensure:`.
- Mark views `own`, `lib`, or `new`. For `lib`, state relied-on behavior. Clarify call assumptions in its view or at the call.
- Every variable, including type parameters, has a `var:` meaning shown on hover. `state:` names stored data; layout rules and other relations go in `inv:`.
- Keep logic/cost assumptions short. One step summarizes one logical operation, not each field write; don't transcribe field or branch updates. Split sequential actions joined by `and`, `then`, or semicolons, including in examples. Separate container mutations (insertions, removals, exchanges, or replacements) from map/index writes; one abstract index-repair step may summarize related entries, including in key/value maps. `return @mutator` takes a call step and a separate return step.
- State each fact once. The member list shows the API. Add a short `why:` only for a reason not clear from the contract or step; keep it behind a marker.
- Write in the conversation language; use precise LaTeX. Use abstract data and errors; omit programming-language names, library types, exception names, and file names. One short sentence per row; no paragraphs in `assume`, `ensure`, `doc`, or steps.

Before rendering, check docs/results, every variable meaning, one logical action per step, and brevity. Match same-scope example density by shortening rows, never dropping required content or combining actions. Follow the DSL.

Save the `.view` beside the task plan, or in `logic-view/` at the project root if there is no plan location. Do not commit.

## Render and review

Render the actual view path; `skill_dir` is the folder containing this `SKILL.md`:

```sh
node "<skill_dir>/scripts/render.mjs" "<task .view>"
```

Fix errors and warnings; disclose any intentional warning. Report the HTML path and 3–5 least-certain points. Wait for the owner's explicit approval before implementation, even if asked to design and implement, unless the task explicitly waives the wait. If the owner gives feedback, revise and render again, name the changed steps, and wait for review. After approval, implement from the view; if implementation requires a logic change, update the view, explain it, and get approval first.
