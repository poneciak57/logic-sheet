const TABS = ROOTS;
const SHEETS = {};
const SRC = SOURCES;

// ---- inline rendering: $math$, @refs, *emphasis*
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// ---- variables: "var: name | one sentence" lines; every use of the name in math becomes hoverable
const VARS = [];
function scope(sheet) {
  if (sheet._scope) return sheet._scope;
  const map = {};
  const add = sh => sh.vars.forEach(([name, desc]) => {
    if (name in map) return;
    VARS.push({ name, desc, sheet: sh });
    map[name] = VARS.length - 1;
  });
  add(sheet);                                             // own names first
  for (let p = sheet.name; p.includes('.');) {            // then enclosing struct, role, protocol
    p = p.slice(0, p.lastIndexOf('.'));
    if (SHEETS[p]) add(SHEETS[p]);
  }
  Object.values(SHEETS).filter(x => x.file === sheet.file).forEach(add);   // then the rest of the plan
  return sheet._scope = map;
}
function markVars(src, map) {
  const names = Object.keys(map).sort((a, b) => b.length - a.length);
  const wrap = n => `{\\htmlData{v=${map[n]}}{${n}}}`;
  let out = '', i = 0, m;
  while (i < src.length) {
    const rest = src.slice(i);
    if ((m = rest.match(/^\\(mathrm|text|mathbf|mathit|operatorname)\s*\{/))) {   // words, not variables
      let j = m[0].length, depth = 1;
      while (j < rest.length && depth) {
        if (rest[j] === '\\') { j += 2; continue; }
        if (rest[j] === '{') depth++; else if (rest[j] === '}') depth--;
        j++;
      }
      out += rest.slice(0, j); i += j;
    } else if ((m = rest.match(/^\\[A-Za-z]+/))) {
      out += m[0] in map ? wrap(m[0]) : m[0]; i += m[0].length;
    } else if (rest[0] === '\\') {
      out += rest.slice(0, 2); i += 2;
    } else if ((m = rest.match(/^[A-Za-z]+/))) {
      const run = m[0];
      const name = names.find(n => n.length >= run.length && rest.startsWith(n) && !/[A-Za-z]/.test(rest[n.length] || ''));
      if (name) { out += wrap(name); i += name.length; } else { out += run; i += run.length; }
    } else { out += rest[0]; i++; }
  }
  return out;
}
function tex(s, ctx) {
  try { return katex.renderToString(ctx ? markVars(s, scope(ctx)) : s, { throwOnError: false, trust: true, strict: 'ignore' }); }
  catch (e) { return '<code>' + esc(s) + '</code>'; }
}
function chip(name, live) {
  const kind = SHEETS[name] ? SHEETS[name].kind : 'new';
  const sup = kind === 'own' ? '' : '<sup>' + kind + '</sup>';
  return live
    ? `<button type="button" class="ref ref-${kind}" data-ref="${name}" aria-expanded="false">${name}${sup}</button>`
    : `<span class="ref ref-${kind}">${name}${sup}</span>`;
}
function inline(text, live = true, ctx) {
  return text.split(/(\$[^$]+\$)/).map(part => {
    if (part.length > 2 && part[0] === '$' && part[part.length - 1] === '$') return tex(part.slice(1, -1), ctx);
    return esc(part)
      .replace(/@([A-Za-z_]\w*(?:\.\w+)*)/g, (m, n) => chip(n, live))
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }).join('');
}

// ---- components
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
const KIND_TAG = { lib: 'library', new: 'to be written' };
function tags(s) {
  let t = '';
  if (s.type !== 'fn') t += `<span class="tag">${s.type}</span>`;
  if (KIND_TAG[s.kind]) t += `<span class="tag">${KIND_TAG[s.kind]}</span>`;
  return t;
}
function membersOf(name) {
  return Object.values(SHEETS).filter(s =>
    s.name.startsWith(name + '.') && !s.name.slice(name.length + 1).includes('.'));
}
function renderAttrs(attrs, card, ctx) {
  const box = el('div', 'contract');
  let prev = null;
  for (const [k, v] of attrs) {
    if (k === 'why') continue;
    const row = el('div', 'row k-' + k,
      `<div class="rowline"><span class="key">${k === prev ? '' : k}</span><span class="val">${inline(v, !card, ctx)}</span></div><div class="slot"></div>`);
    row.dataset.host = '';
    box.append(row);
    prev = k;
  }
  return box;
}
function whys(attrs) {
  const reasons = attrs.filter(([k]) => k === 'why').map(([, text]) => text);
  return reasons.map((text, i) =>
    `<button type="button" class="why" aria-label="Why${reasons.length > 1 ? ' ' + (i + 1) : ''}" aria-describedby="pop" data-why="${esc(text)}">?</button>`
  ).join('');
}
function renderSteps(steps, prefix, ctx) {
  const ol = el('ol', 'steps');
  steps.forEach((st, i) => {
    const num = prefix + (i + 1);
    const regularAttrs = st.attrs.filter(([k]) => k !== 'why');
    const deep = regularAttrs.length || st.steps.length;
    const marker = deep
      ? `<button type="button" class="num tog" aria-expanded="false" aria-label="Step ${num}, show detail">${num}<span class="car">▸</span></button>`
      : `<span class="num">${num}</span>`;
    const li = el('li', 'step', `<div class="line">${marker}<span class="txt">${inline(st.text, true, ctx)}${whys(st.attrs)}</span></div><div class="slot"></div>`);
    li.dataset.host = '';
    if (deep) {
      const sub = el('div', 'sub');
      sub.hidden = true;
      if (regularAttrs.length) sub.append(renderAttrs(regularAttrs, false, ctx));
      if (st.steps.length) sub.append(renderSteps(st.steps, num + '.', ctx));
      li.append(sub);
    }
    ol.append(li);
  });
  return ol;
}
function renderMembers(s) {
  const ms = membersOf(s.name);
  if (!ms.length) return null;
  const label = s.type === 'protocol' ? 'roles' : s.type === 'role' ? 'handlers' : 'methods';
  const box = el('div', 'members', `<div class="mlabel">${label}</div>`);
  for (const m of ms) {
    const row = el('div', 'member',
      `<button type="button" class="mrow" aria-expanded="false" data-member="${m.name}"><span class="car">▸</span><span class="sig">${tex(m.sig || m.name, m)}</span>${m.cost ? `<span class="cost">${tex(m.cost, m)}</span>` : ''}${tags(m)}</button><div class="slot"></div>`);
    row.dataset.host = '';
    box.append(row);
  }
  return box;
}
// mode: 'full' | 'bare' (no header, used under a member row) | 'card' (contract only, used on hover)
function renderSheet(name, mode = 'full') {
  const s = SHEETS[name];
  const box = el('article', 'sheet');
  if (!s) {
    box.classList.add('kind-new');
    box.innerHTML = `<div class="headline"><span class="ref ref-new">${esc(name)}</span><span class="tag">to be written</span></div><p class="doc">No view yet. The name states the intent.</p>`;
    return box;
  }
  box.classList.add('kind-' + s.kind);
  if (mode !== 'bare') {
    box.append(el('header', 'head',
      `<div class="headline"><span class="sig">${tex(s.sig || s.name, s)}</span>${s.cost ? `<span class="cost">${tex(s.cost, s)}</span>` : ''}${tags(s)}${mode === 'card' ? '' : whys(s.attrs)}</div>${s.doc ? `<p class="doc">${inline(s.doc, mode !== 'card', s)}</p>` : ''}`));
  } else {
    if (s.doc) box.append(el('p', 'doc', inline(s.doc, true, s)));
    if (whys(s.attrs)) box.append(el('div', 'headline bare-why', whys(s.attrs)));
  }
  const regularAttrs = s.attrs.filter(([k]) => k !== 'why');
  if (regularAttrs.length) box.append(renderAttrs(regularAttrs, mode === 'card', s));
  if (mode === 'card') {
    const n = s.steps.length, m = membersOf(name).length;
    if (n || m) box.append(el('div', 'hint', 'Click to read ' + (n ? n + (n === 1 ? ' step' : ' steps') : m + ' members')));
    return box;
  }
  if (s.steps.length) box.append(renderSteps(s.steps, '', s));
  const mem = renderMembers(s);
  if (mem) box.append(mem);
  if (!s.attrs.length && !s.steps.length && !mem) box.append(el('p', 'doc', 'Contract only, no steps written yet.'));
  return box;
}

// ---- page
const view = document.getElementById('view');
const pop = document.getElementById('pop');
const srcEl = document.getElementById('src');
const srcNote = document.getElementById('srcnote');
const srcBtn = document.getElementById('source');
let tab = Object.keys(SOURCES)[0];

function show() {
  const h = location.hash.slice(1);
  tab = Object.prototype.hasOwnProperty.call(SOURCES, h) ? h : Object.keys(SOURCES)[0];
  document.querySelectorAll('.tabs a').forEach(a =>
    a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  view.replaceChildren(renderSheet(TABS[tab]));
  const text = SRC[tab].trim();
  srcEl.textContent = text;
  const lines = text.split('\n').filter(l => l.trim()).length;
  const count = Object.keys(parse(text, tab).views).length;
  srcNote.textContent = IS_DEMO ? `What the agent wrote for this tab: ${count} views in ${lines} lines of plain text.` : `What the agent wrote: ${count} views in ${lines} lines of plain text.`;
  hidePop();
}
function toggleSlot(btn, name, mode) {
  const slot = btn.closest('[data-host]').querySelector(':scope > .slot');
  const open = [...slot.children].find(c => c.dataset.emb === name);
  if (open) { open.remove(); btn.setAttribute('aria-expanded', 'false'); return; }
  const sheet = renderSheet(name, mode);
  sheet.classList.add(mode === 'bare' ? 'bare' : 'embedded');
  sheet.dataset.emb = name;
  slot.append(sheet);
  btn.setAttribute('aria-expanded', 'true');
}
view.addEventListener('click', e => {
  const why = e.target.closest('button.why');
  if (why) { showPop(popFor(why)); return; }
  if (matchMedia('(hover: none)').matches && e.target.closest('[data-v]')) {   // touch: tap a variable to read it
    showPop(popFor(e.target));
    return;
  }
  const tog = e.target.closest('.tog');
  if (tog) {
    const sub = tog.closest('.step').querySelector(':scope > .sub');
    sub.hidden = !sub.hidden;
    tog.setAttribute('aria-expanded', String(!sub.hidden));
    return;
  }
  const mrow = e.target.closest('.mrow');
  if (mrow) { toggleSlot(mrow, mrow.dataset.member, 'bare'); return; }
  const ref = e.target.closest('button.ref');
  if (ref) { hidePop(); toggleSlot(ref, ref.dataset.ref, 'full'); }
});

function varCard(index) {
  const v = VARS[index];
  return el('div', 'sheet varcard', `<span class="sig">${tex(v.name)}</span><span>${inline(v.desc, false)}</span>`);
}
function popFor(target) {
  const why = target.closest('button.why');
  if (why) return [why, el('div', 'sheet whycard', `<span>${inline(why.dataset.why, false)}</span>`)];
  const ref = target.closest('button.ref');
  if (ref) return [ref, renderSheet(ref.dataset.ref, 'card')];
  const v = target.closest('[data-v]');
  return v ? [v, varCard(v.dataset.v)] : null;
}
function showPop([anchor, card]) {
  pop.replaceChildren(card);
  pop.hidden = false;
  const r = anchor.getBoundingClientRect(), p = pop.getBoundingClientRect();
  const left = Math.max(12, Math.min(r.left, innerWidth - p.width - 12));
  const below = r.bottom + 8;
  const top = below + p.height > innerHeight - 8 && r.top - p.height - 8 > 0 ? r.top - p.height - 8 : below;
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}
function hidePop() { pop.hidden = true; }
for (const [on, off] of [['mouseover', 'mouseout'], ['focusin', 'focusout']]) {
  view.addEventListener(on, e => { const hit = popFor(e.target); if (hit) showPop(hit); });
  view.addEventListener(off, e => { if (e.target.closest('button.ref, button.why, [data-v]')) hidePop(); });
}
addEventListener('keydown', e => { if (e.key === 'Escape') hidePop(); });
addEventListener('scroll', hidePop, { passive: true });

document.getElementById('expand').addEventListener('click', () => {
  for (let pass = 0; pass < 8; pass++) {
    const closed = view.querySelectorAll('.tog[aria-expanded="false"], .mrow[aria-expanded="false"]');
    if (!closed.length) break;
    closed.forEach(b => b.click());
  }
});
document.getElementById('collapse').addEventListener('click', show);
srcBtn.addEventListener('click', () => {
  const open = srcEl.hidden;
  srcEl.hidden = srcNote.hidden = !open;
  srcBtn.setAttribute('aria-expanded', String(open));
  srcBtn.textContent = open ? 'Hide source' : 'Show source';
});

for (const key of Object.keys(SOURCES)) Object.assign(SHEETS, parse(SOURCES[key].trim(), key).views);
addEventListener('hashchange', show);
show();
