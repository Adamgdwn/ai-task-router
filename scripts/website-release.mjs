// Only a release requires a live GitHub check. No website writes or deployment.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { requireGitHubMain } from './github-main.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));
const baseline = new URL('../release/oldskoolai-2026-12-30.json', import.meta.url);
const read = file => readFileSync(file, 'utf8');
const parse = file => JSON.parse(read(file));
const mount = '/tools/ai-task-router/';
const published = parse(baseline);
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();

export function inventory(dir, prefix = '') {
  const files = {};
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const entry = prefix + name;
    const stat = lstatSync(path);
    assert(!stat.isSymbolicLink(), 'Unexpected symlink: ' + entry);
    if (stat.isDirectory()) Object.assign(files, inventory(path, entry + '/'));
    else {
      assert(stat.isFile(), 'Unexpected file type: ' + entry);
      files[entry] = createHash('sha256').update(readFileSync(path)).digest('hex');
    }
  }
  return files;
}

export function verify(dir, receipt) {
  assert.equal(receipt.schema, 1);
  assert.equal(receipt.mount, mount);
  assert.deepEqual(inventory(dir), receipt.files, 'Static files differ, are missing or include unexpected files');
  const html = read(join(dir, 'index.html'));
  const sw = read(join(dir, 'service-worker.js'));
  const manifest = parse(join(dir, 'manifest.webmanifest'));
  assert.equal(manifest.scope, mount);
  assert.equal(manifest.start_url, mount + 'index.html');
  assert.equal(manifest.id, manifest.start_url);
  assert.equal(receipt.files['brand/router.webp'], published.files['brand/router.webp'], 'Review illustration change');
  for (const name of Object.keys(published.files).filter(name => !name.startsWith('assets/'))) {
    assert(receipt.files[name], 'Missing public asset: ' + name);
  }
  const assets = Object.keys(receipt.files).filter(name => name.startsWith('assets/'));
  const allowed = new Set(Object.keys(published.files).filter(name => !name.startsWith('assets/')));
  for (const name of Object.keys(receipt.files)) {
    assert(allowed.has(name) || /^assets\/[\w.-]+\.(js|css)$/.test(name), 'Unexpected output: ' + name);
    if (name.endsWith('.js') || name.endsWith('.html')) {
      assert(!/TYPESAFE_API_KEY|api\.typesafe\.ai|\/api\/(?:classify|ai-guide)|\/v1\/systemone/.test(read(join(dir, name))), 'Free build contains a provider path');
    }
  }
  for (const ext of ['.js', '.css']) assert(assets.some(a => a.endsWith(ext) && html.includes(mount + a)));
  for (const a of assets) assert(sw.includes('"/' + a + '"'), 'Not precached: ' + a);
  for (const [, path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    assert(path.startsWith(mount) && receipt.files[path.slice(mount.length)], 'Broken or outside mount: ' + path);
  }
}

// Read the deployable Git tree itself. A clean or dirty checkout can both be misleading.
export function verifyRevision(site, ref, receipt) {
  assert.equal(receipt.schema, 1);
  assert.equal(receipt.mount, mount);
  assert.match(ref, /^[A-Za-z0-9][A-Za-z0-9_./-]*$/);
  const run = (...args) => execFileSync('git', ['-C', site, ...args], { maxBuffer: 5_000_000 });
  const commit = run('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').toString().trim();
  const prefix = 'public' + mount;
  const tree = run('ls-tree', '-r', '-z', commit, '--', prefix).toString().split('\0').filter(Boolean);
  assert(tree.length > 0, 'STOP: this revision has no Router. A deployment would remove it.');
  const files = {};
  for (const line of tree) {
    const [meta, path] = line.split('\t');
    const [mode, type, id] = meta.split(' ');
    assert(type === 'blob' && /^100(644|755)$/.test(mode) && path.startsWith(prefix));
    files[path.slice(prefix.length)] = createHash('sha256').update(run('cat-file', 'blob', id)).digest('hex');
  }
  assert.deepEqual(files, receipt.files, 'STOP: the committed Router differs from the approved receipt');
  const content = path => run('cat-file', 'blob', commit + ':' + path).toString();
  const entry = content('src/lib/ai-task-router.ts');
  const hub = content('src/app/ai-task-router/page.tsx');
  assert(entry.includes(mount + 'index.html'), 'Check Router launch URL');
  assert.equal(hub.match(/href=\{AI_TASK_ROUTER_URL\}/g)?.length, 2, 'Review both hub links');
  assert(hub.includes('https://ai-task-router.pages.dev/'), 'Previous plans link missing');
  assert(content('src/lib/campaign-landings.ts').includes('href: AI_TASK_ROUTER_URL'), 'Check campaign link');
  const config = content('next.config.ts');
  assert(config.includes(mount + 'index.html') && config.includes('no-transform'), 'Check Router no-transform rule');
  assert(content('src/lib/ai-task-router.test.ts').includes('AI_TASK_ROUTER_URL'), 'Router site tests missing');
  return commit;
}

function pack(candidate) {
  const dirty = Boolean(git('status', '--porcelain', '--untracked-files=all'));
  const revision = git('rev-parse', 'HEAD');
  if (!candidate) {
    assert(!dirty, 'A release requires a clean checkout of the approved commit. Use candidate for review.');
    requireGitHubMain(revision, source);
  }
  const out = join(source, 'build', 'oldskoolai');
  mkdirSync(out, { recursive: true });
  const root = mkdtempSync(join(out, candidate ? 'candidate-' : 'release-'));
  const dir = join(root, 'public', mount);
  execFileSync(process.execPath, [join(source, 'node_modules/vite/bin/vite.js'), 'build', '--base', mount, '--outDir', dir], {
    cwd: source, stdio: 'inherit', timeout: 90000,
    env: { ...process.env, VITE_JEV_ENABLED: 'false', VITE_GUIDE_ENABLED: 'false' },
  });
  const pagesOnly = join(dir, '_routes.json');
  if (existsSync(pagesOnly)) unlinkSync(pagesOnly);
  const receipt = { schema: 1, source: revision, dirty, candidate, mount, files: inventory(dir) };
  verify(dir, receipt);
  if (!candidate) assert(!git('status', '--porcelain', '--untracked-files=all') && git('rev-parse', 'HEAD') === revision);
  writeFileSync(join(root, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  console.log('Verified ' + (candidate ? 'LOCAL CANDIDATE' : 'RELEASE') + ': ' + root);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , mode, site, receipt] = process.argv;
  if ((mode === 'release' || mode === 'candidate') && !site) pack(mode === 'candidate');
  else if (mode === 'verify' && site) {
    const record = receipt ? parse(receipt) : published;
    verify(join(resolve(site), 'public', mount), record);
    console.log('Verified ' + Object.keys(record.files).length + ' scoped files against ' + (receipt ?? 'the verified live snapshot'));
  } else if (mode === 'verify-ref' && site && receipt) {
    const record = process.argv[5] ? parse(process.argv[5]) : published;
    assert(!record.candidate, 'A candidate is for local review only');
    console.log('Verified website revision ' + verifyRevision(resolve(site), receipt, record));
  } else throw Error('Use candidate | release | verify <website-root> [receipt] | verify-ref <website> <revision> [receipt]');
}
