---
name: logic-view
description: Before implementing a logic-dense algorithm, data structure, protocol, or concurrent system, write and render a logic view for the owner to review. Also use when explicitly invoked as logic-view.
---

# Logic view

For logic-dense work, make a `.view` before writing implementation or tests. Read `references/dsl.md` and the closest example in `examples/` first. The view is a compact explanation for discussion, not a proof or a formal guarantee.

## Write the view

- Put the main view first. Make it readable on its own: signature, cost (state any unknown bound), assumptions, guarantees, and a few short steps. Put detail in nested steps or named views.
- Mark each named view `own` (written here), `lib` (provided elsewhere), or `new` (not implemented yet). For a `lib` view, state what the design relies on.
- Give every variable a one-sentence meaning with `var:`. For each called function, make its assumptions clear in its view or at the call site.
- For every nontrivial step, include an invariant or explain why the step is valid. Use plain language in the conversation language; use LaTeX where precision helps.
- Do not claim the view proves correctness or guarantees behavior. Keep the DSL syntax and keys as described in `references/dsl.md`.

Save the `.view` beside the existing task plan. If the project has no task-plan location, use `logic-view/` in the project root. Do not create commits.

## Render and hand off

Resolve the folder containing this `SKILL.md` as `skill_dir`, then run this command with the actual `.view` path:

```sh
node "<skill_dir>/scripts/render.mjs" "<task .view>"
```

For example, if this file is at `skills/logic-view/SKILL.md` in the project:

```sh
skill_dir="skills/logic-view"
node "$skill_dir/scripts/render.mjs" "logic-view/indexed-heap.view"
```

If parsing reports errors, correct the `.view` and render again until there are none. Fix warnings; if a warning is intentional, disclose it to the owner. Then report the actual HTML path and 3–5 places you are least sure about. Stop and wait for the owner's explicit approval before writing code. A request to design and implement does not waive this wait; proceed without waiting only when the task explicitly says to do so.

If the owner gives feedback, revise the view, render it again, name the changed steps, and stop for review. After approval, implement according to the view and its names. If implementation needs to deviate, update the view, explain the change, and get approval before making that deviation.
