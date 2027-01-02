import { build } from 'esbuild';
import { existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pluginEntry = resolve(root, 'plugin/src/modules/csschunks.ts');

if (!existsSync(pluginEntry)) {
  console.error('Missing plugin build output. Run `npm run build:plugin` before building the integration.');
  process.exit(1);
}

try {
  await build({
    entryPoints: [resolve(root, 'integration/theme.ts')],
    outfile: resolve(root, 'theme.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    loader: { '.svg': 'dataurl' },
    plugins: [
      {
        name: 'siyuan-runtime-shim',
        setup(build) {
          build.onResolve({ filter: /^siyuan$/ }, () => ({
            path: resolve(root, 'integration/siyuan.ts'),
          }));
        },
      },
    ],
  });
  console.log('Build complete: theme.js');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
