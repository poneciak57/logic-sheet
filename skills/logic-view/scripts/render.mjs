#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const skillDir = fileURLToPath(new URL('../', import.meta.url));
const { parse, formatDiagnostic } = createRequire(import.meta.url)('../assets/parser.js');
const escapeHTML = text => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
// Keep source text inside JavaScript data, even when it contains HTML end tags.
const scriptData = value => `JSON.parse(${JSON.stringify(JSON.stringify(value)).replace(/</g, '\\u003c')})`;

async function render(input, demo) {
  const files = demo
    ? ['algorithm', 'data-structure', 'distributed'].map(name => resolve(skillDir, 'examples', name + '.view'))
    : [resolve(input)];
  const sources = Object.create(null), roots = Object.create(null), diagnostics = [];
  for (const file of files) {
    const key = basename(file, '.view');
    const source = await readFile(file, 'utf8');
    const parsed = parse(source, file);
    sources[key] = source;
    roots[key] = parsed.root;
    diagnostics.push(...parsed.diagnostics);
  }
  for (const diagnostic of diagnostics) console.error(formatDiagnostic(diagnostic));
  if (diagnostics.some(diagnostic => diagnostic.severity === 'error')) {
    process.exitCode = 1;
    return;
  }
  const [template, styles, parser, renderer] = await Promise.all(
    ['page.html', 'page.css', 'parser.js', 'render.js'].map(name => readFile(resolve(skillDir, 'assets', name), 'utf8'))
  );
  const title = demo ? 'Logic views prototype' : basename(input);
  const intro = 'The agent writes the logic as a view. You read the top level, open only what you doubt, then approve.';
  const header = `<h1>${escapeHTML(demo ? 'Logic views' : title)}</h1>\n  <p>${intro}${demo ? ' All three views below are examples.' : ''}</p>`;
  const tabs = demo ? `<nav class="tabs" aria-label="Examples">\n${Object.keys(sources).map(key => {
    const label = key.replace(/-/g, ' ').replace(/^./, char => char.toUpperCase());
    return `    <a href="#${key}">${escapeHTML(label)}</a>`;
  }).join('\n')}\n  </nav>` : '';
  const scripts = `<script>\n${parser}\n</script>\n<script>\nconst SOURCES = ${scriptData(sources)};\nconst ROOTS = ${scriptData(roots)};\nconst IS_DEMO = ${demo};\n${renderer}\n</script>`;
  const values = { TITLE: escapeHTML(title), HEADER: header, TABS: tabs, STYLES: styles, SCRIPTS: scripts };
  const html = template.replace(/\{\{(TITLE|HEADER|TABS|STYLES|SCRIPTS)\}\}/g, (_, key) => values[key]);
  const output = demo ? resolve(skillDir, '../../demo/index.html') : resolve(dirname(input), basename(input, '.view') + '.html');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html);
  console.log(output);
}

const args = process.argv.slice(2);
if (args.length !== 1 || (args[0] !== '--demo' && extname(args[0]) !== '.view')) {
  console.error('Usage: node render.mjs <file.view> | --demo');
  process.exitCode = 1;
} else {
  try {
    await render(args[0], args[0] === '--demo');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
