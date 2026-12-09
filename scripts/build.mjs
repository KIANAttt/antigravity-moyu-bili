import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

async function build() {
  const jsRes = await esbuild.build({
    entryPoints: [path.join(root, 'src/ui/app.ts')],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
  });
  const jsCode = jsRes.outputFiles[0].text;

  const rawCss = fs.readFileSync(path.join(root, 'src/ui/styles.css'), 'utf8');
  const cssRes = await esbuild.transform(rawCss, {
    loader: 'css',
    minify: true,
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Build Logs</title>
  <style>${cssRes.code}</style>
</head>
<body>
  <div id="app"></div>
  <script>${jsCode}</script>
</body>
</html>`;

  fs.writeFileSync(path.join(distDir, 'app.html'), html, 'utf8');

  await esbuild.build({
    entryPoints: [path.join(root, 'src/server.mjs')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    packages: 'external',
    outfile: path.join(distDir, 'server.mjs'),
  });

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built dist/app.html (${sizeKb} KB) and dist/server.mjs`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
