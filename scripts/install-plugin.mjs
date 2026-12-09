import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const targetDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'build-logs');

function run(cmd, cwd) {
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function copyRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

console.log('[install-plugin] Building bundle...');
run('node scripts/build.mjs', repoRoot);

const prevPkgPath = path.join(targetDir, 'package.json');
const nextPkgPath = path.join(repoRoot, 'package.json');
const prevPkg = fs.existsSync(prevPkgPath) ? fs.readFileSync(prevPkgPath, 'utf8') : '';
const nextPkg = fs.readFileSync(nextPkgPath, 'utf8');
const needInstall = !fs.existsSync(path.join(targetDir, 'node_modules')) || prevPkg !== nextPkg;

fs.mkdirSync(targetDir, { recursive: true });
for (const file of ['plugin.json', 'mcp_config.json', 'package.json']) {
  fs.copyFileSync(path.join(repoRoot, file), path.join(targetDir, file));
}
for (const dir of ['assets', 'skills', 'dist']) {
  copyRecursive(path.join(repoRoot, dir), path.join(targetDir, dir));
}

if (needInstall) {
  console.log('[install-plugin] Installing production dependencies...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  run(`${npmCmd} install --omit=dev`, targetDir);
}

console.log(`[install-plugin] Installed Build Logs plugin to: ${targetDir}`);
console.log('[install-plugin] Open "+" -> "Build Logs" in Antigravity side pane to use.');
