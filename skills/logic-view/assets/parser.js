(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof root !== 'undefined') {
    root.parse = api.parse;
    root.formatDiagnostic = api.formatDiagnostic;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const HEAD_KEYS = ['sig', 'doc', 'cost', 'type'];
  const KEYS = ['sig', 'cost', 'doc', 'type', 'var', 'assume', 'ensure', 'inv', 'dec', 'fx', 'why', 'state', 'msg', 'def'];
  const TYPES = ['struct', 'role', 'protocol'];
  const KINDS = ['own', 'lib', 'new'];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function nearest(value, choices) {
    const lower = value.toLowerCase();
    const prefixes = choices.filter(choice => lower.startsWith(choice.toLowerCase()));
    if (prefixes.length) return prefixes.sort((a, b) => b.length - a.length)[0];
    let best = '', distance = Infinity;
    for (const choice of choices) {
      const d = editDistance(lower, choice.toLowerCase());
      if (d < distance) { distance = d; best = choice; }
    }
    return best;
  }
  function editDistance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0]; row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const old = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = old;
      }
    }
    return row[b.length];
  }
  function formatDiagnostic(d) {
    let out = `${d.file}:${d.line}: ${d.severity}: ${d.message}\n  line: ${d.source}`;
    if (d.fix) out += `\n  fix:  ${d.fix}`;
    return out;
  }
  function parse(src, file) {
    src = String(src == null ? '' : src);
    const lines = src.split('\n'), out = {};
    const diagnostics = [];
    const views = [];
    let root;
    let stack = [];
    let seenHeader = false;
    const report = (severity, line, message, fix) => diagnostics.push({ severity, file, line: line + 1, source: lines[line], message, ...(fix ? { fix } : {}) });
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (!raw.trim()) continue;
      if (/^[ \t]*\t/.test(raw)) report('error', i, 'indentation starts with a tab.', 'Indent nested lines with spaces.');
      if ((raw.match(/\$/g) || []).length % 2) report('error', i, 'this line has an odd number of literal $ characters.', 'Pair each $ to mark the start and end of math.');
      const head = raw.match(/^==\s*([\w.]+)\s*:\s*(\w+)/);
      if (head) {
        seenHeader = true;
        if (!KINDS.includes(head[2])) {
          const suggestion = nearest(head[2], KINDS);
          report('error', i, `unknown view kind "${head[2]}"`, suggestion ? `use "${suggestion}"; expected own, lib, or new` : 'use own, lib, or new');
        }
        if (own(out, head[1])) report('error', i, `view "${head[1]}" is declared more than once`, 'Give each view a unique name.');
        if (root === undefined) root = head[1];
        const sheet = { name: head[1], kind: head[2], type: 'fn', file, vars: [], attrs: [], steps: [] };
        Object.defineProperty(out, sheet.name, { value: sheet, enumerable: true, configurable: true, writable: true });
        views.push({ sheet, headerLine: i });
        stack = [{ indent: -1, node: sheet }];
        continue;
      }
      if (/^==/.test(raw)) {
        report('error', i, 'malformed view header.', 'use one of the forms: == name : own, == name : lib, == name : new');
        continue;
      } else if (!seenHeader) {
        report('error', i, 'content appears before the first valid view header.', 'start the file with a view header such as == name : own');
        continue;
      }
      const indent = (raw.match(/^ */) || [''])[0].length;
      const line = raw.trim();
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (!line.startsWith('- ') && !kv) {
        report('error', i, 'this line is not a view header, key/value line, or step.', 'use key: text for an attribute or - text for a step');
        continue;
      }
      if (kv && !KEYS.includes(kv[1])) {
        const suggestion = nearest(kv[1], KEYS);
        report('error', i, `unknown key "${kv[1]}"`, `use one of ${KEYS.join(', ')}${suggestion ? `; did you mean "${suggestion}"?` : ''}`);
      }
      if (kv && kv[1] === 'type' && !TYPES.includes(kv[2])) {
        const suggestion = nearest(kv[2], TYPES);
        report('error', i, `unknown view type "${kv[2]}"`, suggestion ? `use ${TYPES.join(', ')}; did you mean "${suggestion}"?` : `use ${TYPES.join(', ')}`);
      }
      if (!stack.length) continue;
      while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
      const parent = stack[stack.length - 1].node;
      if (line.startsWith('- ')) {
        const step = { text: line.slice(2), attrs: [], steps: [] };
        parent.steps.push(step);
        stack.push({ indent, node: step });
      } else if (kv) {
        if (kv[1] === 'var') {
          const cut = kv[2].indexOf('|');
          if (cut < 0) report('error', i, 'a var line is missing | between its name and description.', "Write 'var: name | description'.");
          else stack[0].node.vars.push([kv[2].slice(0, cut).trim(), kv[2].slice(cut + 1).trim()]);
          continue;
        }
        if (HEAD_KEYS.includes(kv[1]) && stack.length === 1) parent[kv[1]] = kv[2];
        else parent.attrs.push([kv[1], kv[2]]);
      }
    }
    const known = Object.keys(out);
    const incoming = new Set();
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const segments = raw.split(/(\$[^$]+\$)/).filter(part => !(part.length > 2 && part[0] === '$' && part[part.length - 1] === '$'));
      for (const segment of segments) {
        const refs = segment.matchAll(/@([A-Za-z_]\w*(?:\.\w+)*)/g);
        for (const match of refs) {
          const name = match[1];
          if (own(out, name)) incoming.add(name);
          else {
            const suggestion = nearest(name, known);
            report('info', i, `reference "@${name}" does not name a view`, suggestion ? `did you mean "@${suggestion}"?` : `add "== ${name} : new" with a "sig: ..." row if intended`);
          }
        }
      }
    }
    for (const name of known) {
      if (!name.includes('.')) continue;
      const parent = name.slice(0, name.lastIndexOf('.'));
      if (own(out, parent)) incoming.add(name); // renderMembers exposes direct dotted children automatically
    }
    for (let i = 0; i < views.length; i++) {
      const { sheet, headerLine } = views[i];
      if (!sheet.sig) report('error', headerLine, `view "${sheet.name}" is missing sig`, 'add a "sig: ..." row');
      if (i > 0 && !incoming.has(sheet.name)) report('warning', headerLine, `view "${sheet.name}" has no incoming reference or member entry`, 'add an @name reference or move this view before the others');
      if (sheet.kind === 'own' && !sheet.steps.length && !sheet.attrs.length) {
        report('warning', headerLine, `own view "${sheet.name}" has no steps or contract attributes`, 'add a step such as "- text" or a contract row such as "ensure: text"');
      }
    }
    return { views: out, root, diagnostics };
  }
  return { parse, formatDiagnostic };
});
