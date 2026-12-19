# logic-view DSL reference

What to know to write a valid `.view` file: its lines, keys, inline forms and the checks the renderer runs.
Worked examples: [`../examples/`](../examples/). How to render a file: [`README.md`](../../../README.md).

## File shape

A complete, valid file with two views:

```
== clamp : own
sig: \mathrm{clamp}(x, lo, hi) \to y
cost: O(1)
doc: limit $x$ to the range from $lo$ to $hi$
var: x | the input value
var: lo | the lower bound
var: hi | the upper bound
var: y | the result
assume: $lo \le hi$
ensure: $lo \le y \le hi$
- if $x < lo$: return $lo$
- if $x > hi$: return $hi$
  why: here $x \ge lo$, so only the upper bound can be broken
- return @identity $(x)$

== identity : new
sig: \mathrm{identity}(x) \to x
doc: return the input unchanged
```

| Line | Form |
|---|---|
| header | `== name : kind`; starts a view, and everything up to the next header belongs to it |
| row | `key: text`; head keys and contract rows below |
| step | `- text`; a row or step indented under a step belongs to that step |

- Every non-blank line is one of these three forms. Blank lines are ignored; there are no comments and no continuation lines.
- One file is one plan. The **first view in the file is the top level**; the page opens on it.
- Keywords are English. Write the text of a view in the language of the conversation with the owner.

## Views

| Part | Rule |
|---|---|
| `name` | letters, digits, `_` and dots; start with a letter or `_`, because `@` references only match such names |
| unique name | each name appears in one header only |
| dotted name | `X.y` is a member of `X`: the page lists it under the view `X`, as in `lru.get` under `lru`; with no view `X` there is no list |
| `kind` | one of the three below |

| Kind | Means | Page shows |
|---|---|---|
| `own` | written in this plan | no tag |
| `lib` | comes from a library; its rows say what we rely on | tag "library", reference marked `lib` |
| `new` | does not exist yet; the name states the intent | tag "to be written", reference marked `new` |

## Head keys

Write head keys unindented, directly under the header.

| Key | Value | Required | Page shows |
|---|---|---|---|
| `sig` | LaTeX without `$`, e.g. `\mathrm{relax}(u, v)` | yes, in every view | headline and member row |
| `cost` | LaTeX without `$`, e.g. `O(\log V)` | no | right of the headline |
| `doc` | one line of text with inline forms | no | under the headline and in the hover card; in member lists, first in the expanded part |
| `type` | `struct`, `role` or `protocol`; leave out for a function | no | tag with the type; members listed as methods, handlers (role) or roles (protocol) |
| `var` | `name \| one sentence`; name as written in math: `d`, `\delta`, `n_p` | no, repeatable | nothing in the body; each variable's meaning on hover over its name in math |

## Contract rows

Rows are repeatable and keep their order. Unindented rows belong to the view; rows indented under a step belong to that step.

| Key | Use it for | Example from `examples/` |
|---|---|---|
| `assume` | what must hold before; in a `lib` view, what we rely on | `assume: $\forall (u,v) \in E:\ w(u,v) \ge 0$` |
| `ensure` | what holds after; `x'` is the value after | `ensure: $d_v' = \min(d_v,\ d_u + w(u,v))$` |
| `inv` | what always holds: for the view, or for every round of a step | `inv: $\forall v \in S:\ d_v = \delta(s,v)$` |
| `dec` | a quantity that shrinks each round, so the step ends | `dec: $\|Q\|$ + number of edges not yet relaxed` |
| `fx` | side effects and consequences a caller must know | `fx: may push to $Q$; the old entry for $v$ stays and becomes stale` |
| `why` | a helpful reason, in one short sentence; shown only when its `?` marker is hovered, focused or clicked | `why: this write is the commit point` |
| `state` | stored data of a struct or role; put layout rules and relations in `inv` | `state: $dec \in \{\bot,\ commit,\ abort\}$, in the log` |
| `msg` | one message of a protocol, with sender and receiver | `msg: $\mathrm{Prepare}(tx)$, $C \to$ every $P_i$` |
| `def` | accepted key; no example uses it yet | — |

## Steps

- A step is `- ` followed by text. The page numbers steps itself: `1`, `2`, then `2.1` for a substep.
- Indent with spaces only; the examples use two spaces per level. A step or row indented deeper than the step above belongs to it.
- A step with rows other than `why`, or substeps, opens on click; `why` uses its own marker. Keep the top level short: the details go in substeps and in other views.

## Inline forms

Inline forms work in `doc`, row text, step text and the `var` sentence. `sig` and `cost` are whole LaTeX.

| Form | Means | Rule |
|---|---|---|
| `$...$` | LaTeX, rendered with KaTeX | every line has an even number of `$`; there is no literal `$`; bad LaTeX shows red on the page and is not checked |
| `@name` | reference to the view `name` | the full name as in its header, e.g. `@lru.touch`, also inside `lru`; hover shows its contract, click opens it inline |
| `*text*` | emphasis | for a word or two, e.g. `*in doubt*` |

- `@name` and `*text*` do nothing inside `$...$`.
- `@name` with no view is valid: the page shows it as "to be written".

## Variables

| Rule | Detail |
|---|---|
| where hover works | only inside math: `sig`, `cost` and `$...$`; a name in plain text gets no hover |
| lookup order | the view's own `var`, then its dotted parents (`lru` for `lru.get`), then every view in the file |
| matching | whole names only: `d` does not match inside `dec`; the longest name wins |
| never matched | text inside `\mathrm{}`, `\text{}`, `\mathbf{}`, `\mathit{}`, `\operatorname{}`; write words and function names there |

## Conventions in the examples

The renderer does not check these; follow them for a consistent read.

| Convention | Example |
|---|---|
| call with arguments: reference, then arguments in math | `@relax $(u, v)$`, `@lru.evict $()$` |
| assignment | `$d_s \gets 0$` |
| value after the step, in `ensure` | `$map'[k] = v$` |
| handler signature in a `role` | `\mathbf{on}\ \mathrm{Vote}(tx, b)\ \mathbf{from}\ P_i` |

## Checks

The render command, [`scripts/render.mjs`](../scripts/render.mjs), checks the file first. Each message gives the file and line, the level, what is wrong, the line itself and how to fix it:

```
paxos.view:14: error: unknown key "invariant"
  line: invariant: $n_p > n_a$
  fix:  use one of sig, cost, doc, type, var, assume, ensure, inv, dec, fx, why, state, msg, def; did you mean "inv"?
```

| Level | Effect |
|---|---|
| error | no page is written; the command exits with an error code; fix the file and render again |
| warning | the page is written; fix it or name the warning to the owner |
| info | printed only |

| Level | Case | Fix |
|---|---|---|
| error | text before the first header | start the file with `== name : kind` |
| error | header without a kind, or a kind other than `own`, `lib`, `new` | write `== name : own`, `lib` or `new` |
| error | a line that is not a header, a `key: text` row or a `- text` step | make it a step, a row, or join it to the line above |
| error | unknown key | use a head key or a row key from the tables above |
| error | view without `sig` | add `sig:` with the signature in LaTeX |
| error | `var:` without `\|` | write `var: name \| one sentence` |
| error | `type:` other than `struct`, `role`, `protocol` | use one of the three, or drop `type:` for a function |
| error | the same view name twice in the file | rename one view or merge the two |
| error | indentation with a tab | indent with spaces |
| error | odd number of `$` in a line | close the math with `$` |
| warning | no `@` reference and no member list leads to a view other than the first | reference it with `@name` where it is used, or remove it |
| warning | an `own` view with no steps and no contract rows | add steps or rows, or mark it `new` |
| info | `@name` with no view; the command lists them to catch typos | check the spelling, or write the view |
