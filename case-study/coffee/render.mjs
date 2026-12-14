// Usage:
//   node render.mjs checks 0,3,6,...           -> renders/check-<t>.png
//   node render.mjs video <name> [fps] [from] [to]  -> renders/<name>.mp4 (silent)
// Env: W, H (default 1280x720)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root = path.dirname(fileURLToPath(import.meta.url));
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const mime = {'.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg'};
const server = http.createServer((req, res) => {
  if (req.url === '/favicon.ico') {res.writeHead(204);res.end();return;}
  const p = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  let q = p; if (fs.existsSync(q) && fs.statSync(q).isDirectory()) q = path.join(q, 'index.html');
  if (!fs.existsSync(q)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', mime[path.extname(q)] || 'application/octet-stream'); fs.createReadStream(q).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    headless: true,
    args: ['--use-gl=angle', '--enable-unsafe-swiftshader',
      ...(process.env.ANGLE_BACKEND ? ['--use-angle=' + process.env.ANGLE_BACKEND] : [])],
  });
  const page = await browser.newPage({viewport: {width: W, height: H}, deviceScaleFactor: 1});
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error(m.type(), m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${W}&h=${H}`);
  await page.waitForFunction(() => window.ready === true, {timeout: 90000});
  console.log('Ready', await page.evaluate(() => ({total: window.TOTAL, inventory: window.inventory})));
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const cdp = await page.context().newCDPSession(page);
  const shot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', {format: 'png', optimizeForSpeed: true, fromSurface: true,
    clip: {x: 0, y: 0, width: W, height: H, scale: 1}})).data, 'base64');
  const mode = process.argv[2];
  fs.mkdirSync(path.join(root, 'renders'), {recursive: true});
  if (mode === 'cover') {
    await page.evaluate(() => {
      window.seek(1.5);
      for (const id of ['caption','detail','credit','progress','line']) document.getElementById(id).style.display='none';
      document.getElementById('label').style.display='none';
      document.getElementById('tag').style.top='320px';
      document.getElementById('kicker').style.top='385px';
      document.getElementById('headline').style.top='430px';
    });
    fs.writeFileSync(path.join(root,'renders','how-brief-coffee-cover.png'),await shot());
    console.log('Cover rendered');
  } else if (mode === 'checks') {
    for (const t of process.argv[3].split(',').map(Number)) {
      const s = Date.now(); await page.evaluate(t => window.seek(t), t);
      fs.writeFileSync(path.join(root, 'renders', `check-${String(t).padStart(5, '0')}.png`), await shot());
      console.log('frame', t, Date.now() - s, 'ms');
    }
  } else if (mode === 'video') {
    const name = process.argv[3], fps = +(process.argv[4] || 30);
    const total = await page.evaluate(() => window.TOTAL);
    const from = +(process.argv[5] || 0), to = +(process.argv[6] || total);
    const dest = path.join(root, 'renders', name + '.mp4');
    const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', dest], {stdio: ['pipe', 'inherit', 'inherit']});
    const done = new Promise((resolve, reject) => {
      ff.once('error', reject);
      ff.once('close', code => code === 0 ? resolve() : reject(new Error('FFmpeg exit ' + code)));
    });
    // Attach a handler immediately while the producer is still capturing frames.
    done.catch(() => {});
    const n = Math.round((to - from) * fps), t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate(t => window.seek(t), from + i / fps);
      const b = await shot();
      await new Promise((resolve, reject) => ff.stdin.write(b, error => error ? reject(error) : resolve()));
      if (i % 60 === 0) console.log(i, '/', n, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
    ff.stdin.end(); await done;
    console.log('Rendered', dest, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
} finally {
  if (browser) await browser.close();
  server.close();
}
