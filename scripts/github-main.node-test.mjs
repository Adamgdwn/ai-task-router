import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { requireGitHubMain } from './github-main.mjs';

const github = 'https://github.com/Adamgdwn/ai-task-router.git';
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
function commit(cwd, message) {
  git(cwd, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    'commit', '--quiet', '--no-gpg-sign', '--allow-empty', '-m', message);
  return git(cwd, 'rev-parse', 'HEAD');
}

// Two disposable Git histories. Only this fixture redirects the public URL.
function fixture(t) {
  mkdirSync('tmp', { recursive: true });
  const root = mkdtempSync(resolve('tmp/main-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const upstream = join(root, 'upstream');
  const checkout = join(root, 'checkout');
  git(root, 'init', '-q', '-b', 'main', upstream);
  for (const file of ['scripts/github-main.mjs', 'scripts/website-release.mjs',
    'scripts/build-guide-kit.mjs', 'release/oldskoolai-2026-12-30.json']) {
    cpSync(file, join(upstream, file));
  }
  git(upstream, 'add', 'release', 'scripts');
  const first = commit(upstream, 'Initial release');
  git(root, 'clone', '-q', upstream, checkout);
  git(checkout, 'config', 'url.' + pathToFileURL(upstream).href + '.insteadOf', github);
  return { upstream, checkout, first };
}

test('accepts the public tip and prior commits even after main advances beyond the checkout', t => {
  const { checkout, upstream, first } = fixture(t);
  requireGitHubMain(first, checkout);
  const next = commit(upstream, 'Newer release');
  requireGitHubMain(first, checkout);
  assert.equal(git(checkout, 'rev-parse', 'origin/main'), first);
  assert.equal(git(checkout, 'rev-parse', 'HEAD'), first);
  assert.equal(git(checkout, 'rev-parse', next + '^{commit}'), next);
});

test('a cached success cannot authorize a release when the remote is unavailable', t => {
  const { checkout, upstream, first } = fixture(t);
  rmSync(upstream, { recursive: true, force: true });
  assert.throws(() => requireGitHubMain(first, checkout), /Could not verify main on GitHub/);
});

test('both release commands refuse clean, unpushed HEAD even if origin/main claims it is pushed', t => {
  const { checkout } = fixture(t);
  const local = commit(checkout, 'Local only');
  git(checkout, 'update-ref', 'refs/remotes/origin/main', local);
  assert.equal(git(checkout, 'status', '--porcelain'), '');
  for (const args of [['scripts/build-guide-kit.mjs', '--release'], ['scripts/website-release.mjs', 'release']]) {
    const result = spawnSync(process.execPath, args, {
      cwd: checkout, encoding: 'utf8', timeout: 15000, env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file' },
    });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, new RegExp(local + ' is not on GitHub main'));
    assert(!existsSync(join(checkout, 'build')));
  }
});
