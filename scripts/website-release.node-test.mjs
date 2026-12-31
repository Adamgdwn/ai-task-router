import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { inventory, verify } from './website-release.mjs';

const mount = '/tools/ai-task-router/';
function shell(t) {
  mkdirSync('tmp', { recursive: true });
  const dir = mkdtempSync('tmp/release-test-');
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  cpSync('public', dir, { recursive: true });
  unlinkSync(join(dir, '_routes.json'));
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.webmanifest'), 'utf8'));
  manifest.scope = mount;
  manifest.id = manifest.start_url = mount + 'index.html';
  writeFileSync(join(dir, 'manifest.webmanifest'), JSON.stringify(manifest));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'index.html'), '<script src="' + mount + 'assets/test.js"></script><link href="' + mount + 'assets/test.css">');
  writeFileSync(join(dir, 'service-worker.js'), '["/assets/test.js","/assets/test.css"]');
  for (const ext of ['js', 'css']) writeFileSync(join(dir, 'assets/test.' + ext), '/* fixture */');
  return dir;
}
const receipt = dir => ({ schema: 1, mount, files: inventory(dir) });
test('website receipts reject stale, missing or modified assets', t => {
  const dir = shell(t);
  const record = receipt(dir);
  verify(dir, record);
  writeFileSync(join(dir, 'assets/stale.js'), 'unreviewed');
  assert.throws(() => verify(dir, record), /Static files differ/);
  unlinkSync(join(dir, 'assets/stale.js'));
  writeFileSync(join(dir, 'assets/test.js'), 'new contents');
  assert.throws(() => verify(dir, record), /Static files differ/);
  unlinkSync(join(dir, 'assets/test.js'));
  assert.throws(() => verify(dir, record), /Static files differ/);
});
test('reject a provider build even with matching digests', t => {
  const dir = shell(t);
  writeFileSync(join(dir, 'assets/test.js'), 'fetch("/api/ai-guide/v1/check")');
  assert.throws(() => verify(dir, receipt(dir)), /provider path/);
});
test('reject a root-scoped worker manifest or replaced artwork', t => {
  const dir = shell(t);
  const manifest = join(dir, 'manifest.webmanifest');
  const original = readFileSync(manifest);
  writeFileSync(manifest, '{"scope":"/"}');
  assert.throws(() => verify(dir, receipt(dir)));
  writeFileSync(manifest, original);
  writeFileSync(join(dir, 'brand/router.webp'), 'wrong image');
  assert.throws(() => verify(dir, receipt(dir)), /illustration/);
});
test('reject an unexpected server file or an unscoped link', t => {
  const dir = shell(t);
  writeFileSync(join(dir, 'server.ts'), '/* server */');
  assert.throws(() => verify(dir, receipt(dir)), /Unexpected output/);
  unlinkSync(join(dir, 'server.ts'));
  const html = join(dir, 'index.html');
  writeFileSync(html, readFileSync(html, 'utf8') + '<script src="/outside.js"></script>');
  assert.throws(() => verify(dir, receipt(dir)), /outside mount/);
});
