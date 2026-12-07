#!/usr/bin/env node
// Dev server tối giản: build -> phục vụ dist/ (clean URL + 404.html), tự build lại khi sửa src/.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const port = Number(process.env.PORT || 8788);

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

let building = Promise.resolve();
const build = () =>
  (building = new Promise((res) => {
    const p = spawn(process.execPath, [join(root, 'scripts', 'build.mjs')], { stdio: 'inherit' });
    p.on('close', res);
  }));

await build();
let timer;
watch(join(root, 'src'), { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(build, 150);
});

async function find(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  for (const f of [clean, join(clean, 'index.html')]) {
    const full = join(dist, f);
    if (!full.startsWith(dist)) continue;
    try {
      if ((await stat(full)).isFile()) return full;
    } catch { /* thử tiếp */ }
  }
  return null;
}

createServer(async (req, res) => {
  await building;
  const { pathname } = new URL(req.url, 'http://x');
  let file = await find(pathname);
  let status = 200;
  if (!file) {
    file = join(dist, '404.html');
    status = 404;
  }
  const body = await readFile(file);
  res.writeHead(status, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
}).listen(port, () => console.log(`Dev server: http://localhost:${port}  (sửa src/ sẽ tự build lại)`));
