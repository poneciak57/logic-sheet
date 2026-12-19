(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = { parse: api.parse };
  if (typeof root !== 'undefined') root.parse = api.parse;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const HEAD_KEYS = ['sig', 'doc', 'cost', 'type'];

  // Return the named views and the first declared name, including integer names.
  function parse(src, file) {
    const out = {};
    let root;
    let stack = [];
    for (const raw of src.split('\n')) {
      if (!raw.trim()) continue;
      const head = raw.match(/^==\s*([\w.]+)\s*:\s*(\w+)/);
      if (head) {
        if (root === undefined) root = head[1];
        const sheet = { name: head[1], kind: head[2], type: 'fn', file, vars: [], attrs: [], steps: [] };
        out[sheet.name] = sheet;
        stack = [{ indent: -1, node: sheet }];
        continue;
      }
      const indent = raw.match(/^ */)[0].length;
      const line = raw.trim();
      while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
      const parent = stack[stack.length - 1].node;
      if (line.startsWith('- ')) {
        const step = { text: line.slice(2), attrs: [], steps: [] };
        parent.steps.push(step);
        stack.push({ indent, node: step });
      } else {
        const kv = line.match(/^(\w+):\s*(.*)$/);
        if (!kv) continue;
        if (kv[1] === 'var') {
          const cut = kv[2].indexOf('|');
          stack[0].node.vars.push([kv[2].slice(0, cut).trim(), kv[2].slice(cut + 1).trim()]);
          continue;
        }
        if (HEAD_KEYS.includes(kv[1]) && stack.length === 1) parent[kv[1]] = kv[2];
        else parent.attrs.push([kv[1], kv[2]]);
      }
    }
    return { views: out, root };
  }
  return { parse };
});
