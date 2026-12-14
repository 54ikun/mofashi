// Serves dist/ (or the folder named first) on a port: `node tools/serve.mjs [folder] [port]`. No caching, so a
// rebuilt page is the page you get.
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { createServer } from 'node:http';
import { extname, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const mobile = process.argv.includes('--mobile');
const root = realpathSync(resolve(here, mobile ? 'dist' : process.argv[2] ?? 'dist'));
const port = Number(process.argv[3] ?? 5405);
const local = Object.values(networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal &&
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address));
const host = mobile ? (process.argv[5] || local[0]?.address) : '127.0.0.1';
if (mobile && !local.some(n => n.address === host)) throw new Error('请先连接局域网，或指定本机的局域网 IPv4 地址。');
const prefix = mobile ? `/${randomBytes(16).toString('hex')}/` : '/';
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4' };

const server = createServer((req, res) => {
  const miss = () => res.writeHead(404).end('not found');
  if (!['GET','HEAD'].includes(req.method) || !req.url.startsWith(prefix)) return miss();
  let file;
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!path.startsWith(prefix) || path.includes('\\') || path.includes(':')) return miss();
    file = realpathSync(resolve(root, path.slice(prefix.length) || 'index.html'));
    const rel = relative(root, file);
    if (rel.startsWith('..') || isAbsolute(rel)) return miss();
    if (statSync(file).isDirectory()) file = realpathSync(resolve(file, 'index.html'));
    if (relative(root, file).startsWith('..') || isAbsolute(relative(root, file)) || !statSync(file).isFile()) return miss();
  } catch { return miss(); }
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Referrer-Policy': 'no-referrer', 'Cache-Control': mobile && extname(file) !== '.html' ? 'private, max-age=300' : 'no-store' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
});
server.listen(port, host, async () => {
  const url = `http://${host}:${server.address().port}${prefix}`;
  console.log(`painted-wanderer on ${url}`);
  if (mobile) {
    const { default: qr } = await import('qrcode-terminal');
    qr.generate(url, { small: true });
    console.log('手机连接同一 Wi-Fi 后扫码。按 Ctrl+C 结束本次试玩。');
  }
});
