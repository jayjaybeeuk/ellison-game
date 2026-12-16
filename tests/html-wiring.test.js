import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function extractModuleScripts(html) {
  const matches = [...html.matchAll(/<script\s+type="module"\s+src="([^"]+)"><\/script>/g)];
  return matches.map((m) => m[1]);
}

function extractInlineHandlers(html) {
  const names = new Set();
  for (const m of html.matchAll(/\bon(?:click|pointerdown|pointerup|pointerleave)="([^"]+)"/g)) {
    const expr = m[1];
    const fnMatch = expr.match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/);
    if (fnMatch && fnMatch[1] !== 'location') {
      names.add(fnMatch[1]);
    }
  }
  return [...names];
}

describe('HTML to ES module wiring', () => {
  const gamePages = [
    'dad-attack.html',
    'chef-pigeon-2.html',
    'pigeon-tube.html',
    'stick-fighter.html',
  ];

  it('index.html links to every game page', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    for (const file of gamePages) {
      assert.ok(indexHtml.includes(`href="${file}"`), `index.html should link to ${file}`);
    }
  });

  for (const file of gamePages) {
    it(`${file} loads an existing module script and has no inline <script> blocks`, () => {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
      assert.equal(/<script>/.test(html), false, `${file} should not contain inline <script>`);
      const scripts = extractModuleScripts(html);
      assert.equal(scripts.length, 1, `${file} should have exactly 1 module script`);
      const scriptPath = path.join(ROOT, scripts[0]);
      assert.equal(fs.existsSync(scriptPath), true, `${scripts[0]} must exist`);
    });
  }

  for (const [htmlFile, mainJs] of [
    ['chef-pigeon-2.html', 'js/chef-pigeon-2/main.js'],
    ['pigeon-tube.html', 'js/pigeon-tube/main.js'],
  ]) {
    it(`every inline handler in ${htmlFile} is bound to window in ${mainJs}`, () => {
      const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
      const mainSrc = fs.readFileSync(path.join(ROOT, mainJs), 'utf8');
      const handlers = extractInlineHandlers(html);
      assert.ok(handlers.length > 0);
      const assignMatch = mainSrc.match(/Object\.assign\(window,\s*\{([\s\S]*?)\}\)/);
      assert.ok(assignMatch, `${mainJs} should bind handlers with Object.assign(window, { ... })`);
      const boundBody = assignMatch[1];
      for (const fn of handlers) {
        assert.ok(
          new RegExp(`\\b${fn}\\b`).test(boundBody),
          `Handler "${fn}" referenced in ${htmlFile} is missing from window bindings in ${mainJs}`,
        );
      }
    });
  }
});
