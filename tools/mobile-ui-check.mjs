// Run against the local preview or the exact URL printed by npm run mobile.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://127.0.0.1:5550/';
const dir = '.rig/mobile-after';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
async function frame(page, name) {
  const scene = await page.evaluate(async () => {
    const canvas = document.querySelector('#view canvas');
    const sample = document.createElement('canvas'); sample.width = 48; sample.height = 32;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    const snap = () => new Promise(resolve => requestAnimationFrame(() => {
      ctx.drawImage(canvas, 0, 0, 48, 32);
      resolve(ctx.getImageData(0,0,48,32).data);
    }));
    const a = await snap();
    for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
    const b = await snap();
    return { colours: new Set(new Uint32Array(a.buffer)).size, changed: a.filter((v,i) => v !== b[i]).length };
  });
  console.log(name, scene);
  assert.ok(scene.colours > 50 && scene.changed > 0, 'game canvas has a moving scene');
  await page.screenshot({ path: `${dir}/${name}.png` });
}
async function controls(page) {
  const issues = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('#touch-controls button, [data-touch="move"]')].filter(b => b.getClientRects().length);
    return buttons.flatMap((b,i) => {
      const r = b.getBoundingClientRect(), a = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      for (const other of buttons.slice(i + 1)) {
        const t = other.getBoundingClientRect();
        const d = Math.hypot(r.x+r.width/2-t.x-t.width/2, r.y+r.height/2-t.y-t.height/2);
        if (d < (r.width+t.width)/2 - .1) return [`${b.dataset.touch} overlaps ${other.dataset.touch}`];
      }
      return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || !b.contains(a) || Math.min(r.width,r.height)<43.9 ? [b.dataset.touch] : [];
    });
  });
  assert.deepEqual(issues, []);
}
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: {width:667,height:375}, deviceScaleFactor:2 });
  p.on('pageerror', e => errors.push(e.message));
  p.on('response', r => { if(r.status()>=400 && !r.url().endsWith('.fbx')) errors.push(`${r.status()} ${new URL(r.url()).pathname.split('/').pop()}`); });
  await p.goto(base);
  await p.locator('[data-do=practise]').waitFor({timeout:90000});
  assert.deepEqual(await p.evaluate(() => [window.lab.grade.name, window.lab.probes.length]), ['low',0]);
  for (const [width,height] of [[320,568],[390,844],[568,320],[667,375]]) {
    await p.setViewportSize({width,height});
    await frame(p,`menu-${width}`);
    assert.ok(await p.locator('#lobby').evaluate(el => el.scrollHeight <= el.clientHeight + 1), `menu cropped at ${width}`);
  }
  await p.locator('[data-do=practise]').tap();
  await p.locator('#lobby').waitFor({state:'hidden'});
  await p.locator('#touch-controls[data-mode=duel]').waitFor();
  for (const [width,height] of [[568,320],[667,375],[390,844],[320,568]]) {
    await p.setViewportSize({width,height});
    await frame(p,`duel-${width}`);
    await controls(p);
  }
  await p.locator('[data-touch=pause]').tap();
  await p.locator('[data-do=resume]').waitFor();
  await p.locator('[data-do=leave]').tap();
  await p.locator('[data-do=bosses]').tap();
  await p.setViewportSize({width:740,height:360});
  await frame(p,'boss-select');
  await p.goto(`${base}?sandbox&boss&level=easy`);
  await p.locator('#begin').tap({timeout:100000});
  await p.locator('#touch-controls:not([hidden])').waitFor();
  await p.locator('#title').waitFor({state:'hidden'});
  await frame(p,'boss');
  await controls(p);
  const slot = p.locator('#spells .row .spell').nth(1);
  const prev = await p.locator('[data-touch=cast]').getAttribute('data-art');
  await slot.tap({timeout:4000});
  await p.waitForFunction(art => document.querySelector('[data-touch=cast]').dataset.art !== art,prev,{timeout:4000});
  await p.close();
  const desktop = await browser.newPage({ viewport:{width:1280,height:720} });
  await desktop.goto(base);
  await desktop.locator('[data-do=practise]').waitFor({timeout:90000});
  await frame(desktop,'desktop');
  assert.deepEqual(errors,[]);
  console.log('All UI checks passed');
} finally { console.log('Page errors:', errors); await browser.close(); }
