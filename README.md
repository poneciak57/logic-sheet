# logic-view

A reading format for logic-dense code: an agent writes a **logic view** before coding, and a human reads and approves the logic. A view is compact pseudocode with assumptions, guarantees and invariants in LaTeX. It is an abstraction for discussion, with no formal verification.

The source is plain text in a small DSL, stored in a `.view` file. The renderer makes a standalone HTML page with the source and renderer embedded. The first view in the file is the top level. Hover a method name for its contract or a variable for its meaning; click a method name to open its view inline. Reasons stay behind a small `?` marker: hover, focus or click to read them. Numbered steps can open further detail. The legend sits below the view, and the page follows the system's light or dark mode.

## Install for a project

The whole `skills/logic-view/` folder is the skill. You need Git and Node.js. These commands create a clone and a new project beside it, then link the skill for both Claude Code and Codex:

```sh
git clone https://github.com/poneciak57/logic-view.git logic-view
logic_view_skill="$(pwd)/logic-view/skills/logic-view"
mkdir indexed-heap
cd indexed-heap
mkdir -p .claude/skills .agents/skills
ln -s "$logic_view_skill" .claude/skills/logic-view
ln -s "$logic_view_skill" .agents/skills/logic-view
```

For an existing project, run the clone and variable lines from its parent directory, then replace `mkdir indexed-heap` and `cd indexed-heap` with `cd` to that project's root. Keep the clone in place: the links use its files. Start a new Claude Code or Codex session in the target project after linking the skill. The project locations and invocation syntax follow the [Claude Code skills documentation](https://code.claude.com/docs/en/skills) and [Codex skills documentation](https://learn.chatgpt.com/docs/build-skills).

Explicitly invoke it for a task with `/logic-view <task>` in Claude Code or `$logic-view <task>` in Codex. Explicit invocation is the reliable workflow; automatic selection depends on the agent and task description and has not been tested here. The skill writes the `.view` and rendered `.html` beside the task plan when the project has a plan location, or under `logic-view/` at the project root when it does not. It repairs parser errors and rerenders, then gives you the HTML page and 3–5 points where it is uncertain, and stops for your approval before writing code.

## In this repo

- [`skills/logic-view/assets/`](skills/logic-view/assets/): the shared parser, browser renderer, styles and page template.
- [`skills/logic-view/scripts/render.mjs`](skills/logic-view/scripts/render.mjs): a Node.js command with no packages or build step.
- [`skills/logic-view/examples/`](skills/logic-view/examples/): the three example sources.
- [`demo/index.html`](demo/index.html): the generated example reader with Algorithm (Dijkstra), Data structure (LRU cache) and Distributed (two-phase commit) tabs.
- [`prototypes/index.html`](prototypes/index.html): the frozen visual reference, retaining its original wording.

## Render a file

Run from the repo root, using Node.js:

```sh
node skills/logic-view/scripts/render.mjs skills/logic-view/examples/algorithm.view
```

This writes `skills/logic-view/examples/algorithm.html` next to the source. Open it directly in a browser. It has no tabs; its title is the source file name. The same command accepts any `.view` path, including an absolute path. Existing output at that path is replaced.

To regenerate the committed three-example demo:

```sh
node skills/logic-view/scripts/render.mjs --demo
```

Open `demo/index.html` directly in a browser. Both page forms need network access for KaTeX 0.16.9 and IBM Plex fonts from the same CDNs as the prototype. The command and embedded browser page share the same parser; the command checks input before rendering, stops on errors, and prints warnings and information.
