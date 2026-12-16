import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmpOut = path.join(os.tmpdir(), `daftar-verify-${process.pid}.mjs`);

try {
  await build({
    entryPoints: [path.resolve('scripts/verify.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: tmpOut,
  });
  await import(pathToFileURL(tmpOut).href);
} finally {
  if (fs.existsSync(tmpOut)) {
    fs.unlinkSync(tmpOut);
  }
}
