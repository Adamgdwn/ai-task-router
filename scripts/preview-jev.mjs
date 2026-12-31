// Never expose unrelated variables from the workstation's environment loader to Vite.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const vite = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
const { PATH, HOME, SystemRoot, TEMP, TMPDIR, TYPESAFE_API_KEY } = process.env;
if (!TYPESAFE_API_KEY) console.warn("Jev is unconfigured. Requests will fall back to the local router.");
const result = spawnSync(process.execPath, [vite, "--mode", "jev", "--host", "127.0.0.1", ...process.argv.slice(2)], {
  env: { PATH, HOME, SystemRoot, TEMP, TMPDIR, TYPESAFE_API_KEY },
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
