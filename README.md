# logic-view

A reading format for logic-dense code: an agent writes a **logic view** before coding, and a human reads and approves the logic. A view is compact pseudocode with assumptions, guarantees and invariants in LaTeX. It is an abstraction for discussion, with no formal verification.

The source is plain text in a small DSL, stored in a `.view` file. The renderer makes a standalone HTML page with the source and renderer embedded. The first view in the file is the top level. Hover a method name for its contract or a variable for its meaning; click a method name to open its view inline. Numbered steps can open further detail. The legend sits below the view, and the page follows the system's light or dark mode.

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
