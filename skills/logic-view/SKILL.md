---
name: logic-view
description: Before implementing a logic-dense algorithm, data structure, protocol, or concurrent system, write and render a logic view for the owner to review. Also use when explicitly invoked as logic-view.
---

# Logic view

Before code or tests, read `references/dsl.md` and the closest example in `examples/`. A `.view` is the simplest text that lets a reader check the logic, not a proof. Match the example's density; use one short line when enough.

## Write

- Main view: signature, cost (state unknown bounds), assumptions, guarantees, short steps. Nest only details needed to check the logic.
- Mark views `own`, `lib`, or `new`. For `lib`, state the behavior relied on. Keep each call's assumptions clear in its view or at the call.
- Use `var:` only for names still unclear after reading the signature and state. `state:` names stored data; layout rules and other relations belong in `inv:`.
- Keep assumptions to what changes the logic or cost, usually one short line. Put guarantees in `ensure:`. A step says what happens in a short sentence; summarize the operation instead of transcribing its branches and variable updates.
- Say each fact once, including across contracts and steps. Shared assumptions belong in the parent. The member list already shows the API. Default to no `why:`; add one short clause only to explain a surprising step, never a policy choice or the step itself.
- Write short sentences in the conversation language; use LaTeX where precision helps. Use abstract data and errors, without programming-language names, library types, exception names or file names.

Before rendering, reread and trim: cut repeated facts (also in `var:`), shorten each sentence, separate state from invariants, and drop obvious `why` rows. Keep only what the reader needs to check the logic. Follow the DSL in `references/dsl.md`.

Save the `.view` beside the task plan, or in `logic-view/` at the project root if there is no plan location. Do not commit.

## Render and review

Render the actual view path; `skill_dir` is the folder containing this `SKILL.md`:

```sh
node "<skill_dir>/scripts/render.mjs" "<task .view>"
```

Fix errors and warnings; disclose any intentional warning. Report the HTML path and 3–5 least-certain points. Wait for the owner's explicit approval before implementation, even if asked to design and implement, unless the task explicitly waives the wait. If the owner gives feedback, revise and render again, name the changed steps, and wait for review. After approval, implement from the view; if implementation requires a logic change, update the view, explain it, and get approval first.
