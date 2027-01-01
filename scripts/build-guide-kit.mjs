// Local integration kit. This is separate from the free, public website artifact.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { requireGitHubMain } from './github-main.mjs';
import { inventory } from './website-release.mjs';

assert(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--release'),
  'Use node scripts/build-guide-kit.mjs [--release]');
const release = process.argv[2] === '--release';
const version = release ? '1.3.0' : '1.3.0-preview.1';
const root = resolve('build', 'guide');
const entries = { policy: 'server/guideDecisions.ts', client: 'src/guide/YourAiGuide.tsx' };
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const rev = git('rev-parse', 'HEAD');
const dirty = Boolean(git('status', '--porcelain', '--untracked-files=all'));

function checkSource() {
  assert.equal(git('rev-parse', 'HEAD'), rev, 'Source revision changed during build');
  assert(!git('status', '--porcelain', '--untracked-files=all'), 'Release requires a clean committed checkout');
}
if (release) {
  checkSource();
  requireGitHubMain(rev, process.cwd());
}
mkdirSync(root, { recursive: true });
const outDir = mkdtempSync(join(root, 'v1-'));
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
for (const name of ['vite', '@vitejs/plugin-react', 'typescript', 'zod', 'react']) {
  const path = 'node_modules/' + name;
  assert.equal(JSON.parse(readFileSync(path + '/package.json', 'utf8')).version, lock.packages[path].version);
}

for (const [name, entry] of Object.entries(entries)) {
  console.log('Building standalone ' + name);
  await build({
    configFile: false, envFile: false, publicDir: false, logLevel: 'error', plugins: [react()],
    build: {
      outDir, emptyOutDir: false, sourcemap: false,
      lib: { entry, formats: ['es'], fileName: () => name + '.js', cssFileName: 'guide' },
      rolldownOptions: {
        external: ['react', 'react/jsx-runtime', 'zod'],
        output: { banner: name === 'client' ? '"use client";' : '' },
      },
    },
  });
  const code = readFileSync(join(outDir, name + '.js'), 'utf8');
  assert(!/TYPESAFE_API_KEY|api\.typesafe\.ai|\/api\/classify|\/v1\/systemone/.test(code));
  if (name === 'policy') assert(!/\bfetch\(/.test(code), 'Policy must not send requests');
  else assert(code.includes('/api/ai-guide/v1/check') && !code.includes('jev-1.16.0'));
}

const types = join(outDir, 'types');
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--ignoreConfig', '--declaration', '--emitDeclarationOnly',
  '--allowImportingTsExtensions', '--strict', '--skipLibCheck', '--target', 'ES2020', '--moduleResolution', 'Bundler',
  '--jsx', 'react-jsx', '--module', 'ESNext', '--rootDir', '.', '--outDir', types,
  ...Object.values(entries), 'src/vite-env.d.ts'], { stdio: 'inherit', timeout: 60000 });

// Ship only the declarations referenced by the exported contract and client.
// The stylesheet is a separate package export, imported once by the host.
const exported = ['src/guide/YourAiGuide.d.ts', 'src/guide/contract.d.ts',
  'src/domain/routing/taskIntent.d.ts', 'server/guideDecisions.d.ts'];
for (const file of Object.keys(inventory(types))) {
  const path = join(types, file);
  if (!exported.includes(file)) unlinkSync(path);
  else writeFileSync(path, readFileSync(path, 'utf8').replace('import "./guide.css";', '')
    .replaceAll('.ts";', '.js";').replace('from "./contract";', 'from "./contract.js";'));
}
const zod = JSON.parse(readFileSync('node_modules/zod/package.json', 'utf8')).version;
writeFileSync(join(outDir, 'package.json'), JSON.stringify({
  name: '@oldskoolai/guide', private: true, type: 'module', version, sideEffects: ['*.css'],
  dependencies: { zod }, peerDependencies: { react: '^19.0.0' },
  exports: {
    './policy': { types: './types/server/guideDecisions.d.ts', default: './policy.js' },
    './client': { types: './types/src/guide/YourAiGuide.d.ts', default: './client.js' },
    './guide.css': './guide.css',
  },
}, null, 2) + '\n');

// Loading the artifacts also checks that there is no browser dependency on the server.
const policy = await import(pathToFileURL(join(outDir, 'policy.js')));
const component = await import(pathToFileURL(join(outDir, 'client.js')));
assert.equal(typeof component.YourAiGuide, 'function');
assert.equal(typeof policy.interpretGuide, 'function');
assert.deepEqual(policy.pilotKinds, ['choose', 'safety', 'stuck']);
const request = { version: 1, kind: 'prompt', sensitivity: 'public', consent: true, description: 'Draft a fictional example.' };
assert.deepEqual(policy.guideModelInput(request).state, { description: request.description });
assert(!policy.guideRequest.safeParse({ ...request, consent: false }).success);
assert(!policy.guideRequest.safeParse({ ...request, kind: 'next' }).success);
assert(!policy.guideRequest.safeParse({ ...request, description: 'Give me the answer to step three.' }).success);
assert(!policy.guideRequest.safeParse({ ...request, description: 'Contact me at 555-0101.' }).success);
assert(policy.guideRequest.safeParse({ ...request, description: "I need help to answer the vacation questions." }).success);
assert(!policy.guideRequest.safeParse({ ...request, description: "I need help to answer the graded questions." }).success);
const long = { ...request, description: 'Create a fictional employee welcome notice. '.repeat(20) };
assert.deepEqual(Object.keys(policy.guideModelInput(long).questions), ['label']);
assert(!policy.guideRequest.safeParse({ ...long, kind: 'choose' }).success);
assert(policy.guideResponse.safeParse({ version: 1, kind: 'prompt', status: 'ok', label: 'audience' }).success);
const lesson = { questions: [{ id: 'a7', question: 'Where do I start?' }] };
const stuck = { ...request, kind: 'stuck', description: 'Which document should I start with?' };
assert.equal(policy.guideModelInput(stuck, lesson).questions.pick.criteria.a7, lesson.questions[0].question);
assert(!policy.guideRequest.safeParse({ ...stuck, ...lesson }).success);
const pick = { type: 'choice', choice: 'a7', confidence: 0.4, probabilities: { a7: 0.6, none: 0.4 } };
assert.deepEqual(policy.interpretGuide('stuck', { answers: { pick }, usage: { input_tokens: 120 } }, lesson),
  { result: { version: 1, status: 'ok', kind: 'stuck', answer: 'a7' }, tokens: 120 });
const smoke = join(outDir, 'consumer.ts');
writeFileSync(smoke, [
  'import { guideRequest, guideModelInput, interpretGuide, pilotKinds } from "@oldskoolai/guide/policy";',
  'import { YourAiGuide, type GuideProps } from "@oldskoolai/guide/client";',
  'const props: GuideProps = { access: "standard", nextLesson: { path: "/learn/work/marketing/first-prompts", title: "First prompts" } };',
  'const card = YourAiGuide({ ...props, remoteKinds: pilotKinds });',
  'const lesson: GuideProps = { access: "available", initialKind: "prompt", hintFor: ({ label }) => label === "example" ? "Check the example." : undefined };',
  'const result = interpretGuide(guideRequest.parse({}).kind, {});',
  'const input = guideModelInput({});',
  'import type { PreparedQuestion } from "@oldskoolai/guide/policy";',
  'const questions: readonly PreparedQuestion[] = [{ id: "a7", question: "Where do I start?" }];',
  'const prepared = guideModelInput({}, { questions });',
  'const choice = interpretGuide("stuck", {}, { questions }).result;',
  'if (choice.status === "near") choice.answers.map(id => id.toUpperCase());',
  'const hints = { example: "One", first_step: "Two", verification: "Three", terminology: "Four" };',
  'YourAiGuide({ access: "available", hintFor: ({ label }) => hints[label] });',
  'const titles = new Map<string, string>();',
  'YourAiGuide({ access: "available", hintFor: ({ answer }) => answer ? titles.get(answer) : undefined });',
  'const byId: GuideProps["hintFor"] = d => d.answer !== undefined ? titles.get(d.answer) : hints[d.label];',
  'YourAiGuide({ access: "available", hintFor: byId });',
  'YourAiGuide({ access: "available", noAnswer: "Try another question.", hintFor: d => d.answer !== undefined ? { title: d.answer, text: "Hint" } : hints[d.label] });',
].join('\n'));
try {
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--ignoreConfig', '--noEmit', '--strict',
    '--moduleResolution', 'Bundler', '--module', 'ESNext', '--target', 'ES2020', '--types', 'react', smoke],
    { stdio: 'inherit', timeout: 60000 });
} finally { unlinkSync(smoke); }
const files = inventory(outDir);
assert(files['guide.css'] && files['types/server/guideDecisions.d.ts'] && files['types/src/guide/YourAiGuide.d.ts']);
if (release) checkSource();
const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const receipt = { schema: 1, version, previewOnly: !release, source: rev, dirty,
  packageLockSha256: sha256('package-lock.json'), files };
writeFileSync(join(outDir, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
if (release) {
  const destination = outDir + '-package';
  mkdirSync(destination);
  const [packed] = JSON.parse(execFileSync('npm', ['pack', '--offline', '--ignore-scripts', '--json',
    '--pack-destination', destination, outDir], { encoding: 'utf8', timeout: 30000 }));
  assert.equal(packed.filename, 'oldskoolai-guide-' + version + '.tgz');
  assert.deepEqual(packed.files.map(f => f.path).sort(), [...Object.keys(files), 'receipt.json'].sort());
  checkSource();
  const digest = sha256(join(destination, packed.filename));
  writeFileSync(join(destination, 'SHA256SUMS'), digest + '  ' + packed.filename + '\n');
  console.log('Pinned ' + rev + ' SHA256 ' + digest + ' in ' + destination);
}
console.log('Verified local integration kit: ' + relative(process.cwd(), outDir));
