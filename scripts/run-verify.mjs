import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// verify.ts: المقررات؛ verify-data.ts: الحفظ والتوزيع والاستنساخ
for (const name of ['verify', 'verify-data']) {
  const tmpOut = path.join(os.tmpdir(), `daftar-${name}-${process.pid}.mjs`);
  try {
    await build({
      entryPoints: [path.resolve(`scripts/${name}.ts`)],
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
}
