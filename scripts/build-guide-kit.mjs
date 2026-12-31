// Local integration kit. This is separate from the free, public website artifact.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { inventory } from './website-release.mjs';

const root = resolve('build', 'guide');
mkdirSync(root, { recursive: true });
const outDir = mkdtempSync(join(root, 'v1-'));
const entries = { policy: 'server/guideDecisions.ts', client: 'src/guide/YourAiGuide.tsx' };
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const rev = git('rev-parse', 'HEAD');
const dirty = Boolean(git('status', '--porcelain', '--untracked-files=all'));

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
  name: '@oldskoolai/guide', private: true, type: 'module', version: '1.0.0-preview.0', sideEffects: ['*.css'],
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
const request = { version: 1, kind: 'prompt', sensitivity: 'public', consent: true, description: 'Draft a fictional example.' };
assert.deepEqual(policy.guideModelInput(request).state, { description: request.description });
assert(!policy.guideRequest.safeParse({ ...request, consent: false }).success);
assert(policy.guideResponse.safeParse({ version: 1, kind: 'prompt', status: 'ok', label: 'audience' }).success);
const smoke = join(outDir, 'consumer.ts');
writeFileSync(smoke, [
  'import { guideRequest, guideModelInput, interpretGuide } from "@oldskoolai/guide/policy";',
  'import { YourAiGuide, type GuideProps } from "@oldskoolai/guide/client";',
  'const props: GuideProps = { access: "standard" };',
  'const card = YourAiGuide(props);',
  'const result = interpretGuide(guideRequest.parse({}).kind, {});',
  'const input = guideModelInput({});',
].join('\n'));
try {
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--ignoreConfig', '--noEmit', '--strict',
    '--moduleResolution', 'Bundler', '--module', 'ESNext', '--target', 'ES2020', '--types', 'react', smoke],
    { stdio: 'inherit', timeout: 60000 });
} finally { unlinkSync(smoke); }
const files = inventory(outDir);
assert(files['guide.css'] && files['types/server/guideDecisions.d.ts'] && files['types/src/guide/YourAiGuide.d.ts']);
writeFileSync(join(outDir, 'receipt.json'), JSON.stringify({ schema: 1, previewOnly: true, source: rev, dirty, files }, null, 2) + '\n');
console.log('Verified local integration kit: ' + relative(process.cwd(), outDir));
