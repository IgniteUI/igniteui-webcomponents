// @ts-check
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import report from './report.mjs';

// Storybook docgen reads the sources until the manifest exists. `cem:watch` writes it
// only after a full first run, so run the analyzer here when the file is missing.
const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = fileURLToPath(
  new URL('../custom-elements.json', import.meta.url)
);

if (!existsSync(manifest)) {
  report.info('No manifest found, running the analyzer first...');
  execSync('npm run cem', { cwd: root, stdio: 'inherit' });
}
