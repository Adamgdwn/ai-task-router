import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repository = 'https://github.com/Adamgdwn/ai-task-router.git';
const main = 'refs/heads/main';

function git(cwd, ...args) {
  return spawnSync('git', ['--no-replace-objects', ...args], {
    cwd, encoding: 'utf8', timeout: 20000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
}

// An older release is valid if its exact commit is still in the public history.
// Never substitute a cached tracking ref, another remote, or a local tag.
export function requireGitHubMain(revision, cwd = fileURLToPath(new URL('../', import.meta.url))) {
  const remote = git(cwd, 'ls-remote', '--exit-code', repository, main);
  const tip = remote.status === 0 && /^([0-9a-f]{40})\trefs\/heads\/main$/.exec(remote.stdout.trim())?.[1];
  if (!tip) throw new Error('STOP: Could not verify main on GitHub. Check the connection and retry the release.');
  if (revision === tip) return;

  const ancestry = () => git(cwd, 'merge-base', '--is-ancestor', revision, tip);
  let check = ancestry();
  if (check.status === 128) {
    // GitHub may be ahead of this checkout. Get the objects without moving any refs.
    const fetched = git(cwd, 'fetch', '--no-tags', '--no-recurse-submodules', '--no-write-fetch-head', repository, main);
    if (fetched.status === 0) check = ancestry();
  }
  if (check.status === 1) {
    throw new Error(`STOP: ${revision} is not on GitHub main. Push the approved commit to main before building a release.`);
  }
  if (check.status !== 0) throw new Error('STOP: Could not verify release ancestry. Fetch the full main history and retry.');
}
