import fs from 'node:fs/promises';
import path from 'node:path';

const src = path.resolve('node_modules/unkernel/dist/unkernel.wasm');
const destDir = path.resolve('public/unkernel');
const dest = path.join(destDir, 'unkernel.wasm');

async function main() {
  const srcStat = await fs.stat(src).catch(() => null);
  if (!srcStat) {
    console.warn('[copy-unkernel] node_modules/unkernel/dist/unkernel.wasm not found, skipping.');
    return;
  }

  const destStat = await fs.stat(dest).catch(() => null);
  if (destStat && destStat.size === srcStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
    return;
  }

  await fs.mkdir(destDir, { recursive: true });
  await fs.copyFile(src, dest);
  console.log(`[copy-unkernel] copied unkernel.wasm (${(srcStat.size / 1024 / 1024).toFixed(1)} MB)`);
}

main();
