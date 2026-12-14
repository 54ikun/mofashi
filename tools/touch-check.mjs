// Real Chromium touchscreen regression, plus mouse testing of the same phone HUD.
// node tools/touch-check.mjs [port] [--case=portrait|landscape|mouse] [--screens=directory] [--video=path.webm]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const port = process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? '5550';
const url = `http://127.0.0.1:${port}/?sandbox&nomusic`;
const screenshots = process.argv.slice(2).find(a => a.startsWith('--screens='))?.slice(10);
const video = process.argv.slice(2).find(a => a.startsWith('--video='))?.slice(8);
const only = process.argv.slice(2).find(a => a.startsWith('--case='))?.slice(7);
assert.ok(!only || ['portrait', 'landscape', 'mouse'].includes(only), `unknown case: ${only}`);
const bar = ['fire', 'smite', 'domain', 'doom', 'tornado', 'time', 'cleave', 'gather', 'zenith'];
const control = name => `#touch-controls [data-touch="${name}"]`;
const slot = n => `#spells .row .spell:nth-child(${n})`;
const backToGame = '#lobby button[data-do="resume"]';
const settings = '#lobby button[data-do="settings"]';
const stickSetting = '#lobby button[data-do="touchstick"]';
const backMenu = '#lobby button[data-do="back"]';
const mobileBook = '#book .touch-book';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });

// Chromium wants the previously active points plus the new point for TouchStart,
// all active points for TouchMove, and the departing point (not the survivors) for TouchEnd.
// Sending an empty list ends the whole gesture. CDP produces trusted PointerEvents,
// including isPrimary=false, and applies the browser's real hit testing and touch-action.
async function touchscreen(context, page) {
  const cdp = await context.newCDPSession(page), active = new Map();
  const send = (type, touchPoints = [...active.values()]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const point = (id, { x, y }) => ({ x: Math.round(x), y: Math.round(y), id });
  const t = {
    async down(id, at) { assert.ok(!active.has(id)); active.set(id, point(id, at)); await send('touchStart'); },
    async move(id, at) { assert.ok(active.has(id)); active.set(id, point(id, at)); await send('touchMove'); },
    async up(id) { assert.ok(active.has(id)); const at = active.get(id); active.delete(id); await send('touchEnd', [at]); },
    async cancel() { if (active.size) { active.clear(); await send('touchCancel', []); } },
    async tap(selector) { await t.down(11, await center(page, selector)); await t.up(11); },
  };
  return t;
}

async function center(page, selector) {
  const target = page.locator(selector);
  await target.waitFor({ state: 'visible', timeout: 7000 });
  const r = await target.boundingBox();
  assert.ok(r && r.width && r.height, `${selector} has a usable hit area`);
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
}
const delta = (p, x, y) => ({ x: p.x + x, y: p.y + y });
const state = p => p.evaluate(() => {
  const { walker: w, book, spells } = window.lab;
  return { x: w.feet.x, z: w.feet.z, yaw: w.yaw, pitch: w.pitch, holding: spells.cast.holding,
    charge: spells.cast.charge, key: spells.cast.key, book: book.shown, lock: Boolean(document.pointerLockElement) };
});
const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 7000 });
const log = (name, stage, extra = '') => console.log(`${name}: ${stage} OK${extra ? ` (${extra})` : ''}`);
const shot = async (page, name) => { if (screenshots) await page.screenshot({ path: join(screenshots, `${name}.png`), timeout: 20000 }); };

async function open(viewport, mobile) {
  const context = await b.newContext({ viewport, isMobile: mobile, hasTouch: mobile, locale: 'zh-CN', deviceScaleFactor: mobile ? 2 : 1 });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(s => {
    localStorage.setItem('small-magic.bar', JSON.stringify(s));
    window.__touchCheck = { secondary: 0, starts: 0, bolts: 0 };
    document.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !e.isTrusted) return;
      window.__touchCheck.starts++;
      if (!e.isPrimary) window.__touchCheck.secondary++;
    }, true);
    const observe = () => {
      const n = window.lab?.spells?.bolts.length ?? 0;
      window.__touchCheck.bolts = Math.max(n, window.__touchCheck.bolts);
      requestAnimationFrame(observe);
    };
    observe();
  }, bar);
  await page.goto(url);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  return { context, page, errors };
}

function assertNoLock(s) { assert.equal(s.lock, false, 'touch must not enter pointer lock'); }

async function checkDynamicStick(page, pointer, name) {
  const stick = page.locator(control('move'));
  const fixed = await center(page, control('move'));
  const trigger = await page.evaluate(({x,y,w,h}) => ({
    x: Math.round(Math.min(innerWidth * .38, x + w * .38)),
    y: Math.round(Math.max(innerHeight * .56, y - h * .72)),
  }), fixed);
  assert.ok(Math.hypot(trigger.x - fixed.x, trigger.y - fixed.y) > fixed.w / 2,
    'dynamic stick can start outside the fixed circle');
  assert.equal(await stick.evaluate(el => getComputedStyle(el).opacity), '0');
  const before = await state(page);
  await pointer.down(20, trigger);
  assert.equal(await stick.evaluate(el => getComputedStyle(el).opacity), '1');
  const shown = await center(page, control('move'));
  assert.ok(Math.hypot(trigger.x - shown.x, trigger.y - shown.y) < 2, 'floating base is under the finger');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const neutral = await state(page);
  assert.ok(Math.hypot(neutral.x - before.x, neutral.z - before.z) < .05, 'resting finger is neutral');
  await pointer.move(20, delta(trigger, 4, -Math.max(34, fixed.h * .40)));
  await until(page, ({x,z}) => Math.hypot(window.lab.walker.feet.x-x, window.lab.walker.feet.z-z) > .35, before);
  if (name === 'landscape') {
    const aim = { x: 440, y: 143 };
    const yaw = (await state(page)).yaw;
    await pointer.down(21, aim);
    await pointer.move(21, delta(aim, 45, -12));
    await until(page, yaw => Math.abs(window.lab.walker.yaw - yaw) > .025, yaw);
    await pointer.up(21);
    assert.equal(await stick.evaluate(el => getComputedStyle(el).opacity), '1');
    await shot(page, 'small_magic_dynamic_stick');
    await pointer.cancel();
  } else {
    await pointer.up(20);
  }
  assert.equal(await stick.evaluate(el => getComputedStyle(el).opacity), '0');
  await until(page, () => window.lab.walker.speed < .15);
  assertNoLock(await state(page));
}

async function mobile(name, size) {
  const { context, page, errors } = await open(size, true);
  const t = await touchscreen(context, page);
  try {
    await t.tap('#begin');
    await page.locator('#begin').waitFor({ state: 'hidden' });
    await page.locator('#touch-controls').waitFor({ state: 'visible', timeout: 7000 });
    assert.equal(await page.locator('html').evaluate(el => el.classList.contains('touch-mode')), true);
    assertNoLock(await state(page));
    const limit = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, doc: document.documentElement.scrollWidth, scale: visualViewport.scale }));
    assert.deepEqual(limit, { w: size.width, h: size.height, doc: size.width, scale: 1 });
    for (const name of ['move', 'cast', 'jump', 'dash', 'book', 'pause']) {
      const p = await center(page, control(name));
      assert.ok(p.x > 0 && p.x < size.width && p.y > 0 && p.y < size.height, `${name} is inside the viewport`);
    }
    await shot(page, `small_magic_touch_${name}`);
    log(name, 'touch launch and controls', `${size.width}×${size.height}`);
    const recording = video && name === 'landscape';
    if (recording) await page.screencast.start({ path: video, size: { width: 800, height: 450 }, fps: 18 });

    const move = await center(page, control('move'));
    const looks = await page.locator(control('look')).boundingBox();
    assert.ok(looks, 'an aim surface is laid out');
    const aim = { x: looks.x + looks.width * 0.64, y: looks.y + looks.height * 0.44 };
    assert.equal(await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('[data-touch="look"]')), aim), true, 'aim lands on the aim surface');
    const before = await state(page);
    await t.down(1, move);
    await t.move(1, delta(move, 5, -Math.max(26, move.h * 0.38)));
    await until(page, ({x,z}) => Math.hypot(window.lab.walker.feet.x-x, window.lab.walker.feet.z-z) > 0.35, before);
    await t.down(2, aim);
    await t.move(2, delta(aim, 34, -30));
    await t.move(2, delta(aim, 55, -42));
    await until(page, s => Math.abs(window.lab.walker.yaw - s.yaw) > .025 && Math.abs(window.lab.walker.pitch - s.pitch) > .02, before);
    await t.up(2);
    const releasedAim = await state(page);
    await until(page, ({x,z}) => Math.hypot(window.lab.walker.feet.x-x, window.lab.walker.feet.z-z) > 0.2, releasedAim);
    await t.up(1);
    await until(page, () => window.lab.walker.speed < .15);
    const after = await state(page);
    assert.equal(after.holding, false);
    assert.equal(await page.evaluate(() => window.__touchCheck.bolts), 0, 'look and movement do not cast fire');
    assertNoLock(after);
    log(name, 'simultaneous movement and aim; lifting aim keeps walking');

    const cast = await center(page, control('cast'));
    await t.down(3, cast);
    await until(page, () => window.lab.spells.cast.holding && window.lab.spells.cast.charge > .015);
    await until(page, () => parseFloat(document.querySelector('[data-touch="cast"]').style.getPropertyValue('--fill')) > 0);
    const aimBefore = await state(page);
    await t.down(4, aim);
    await t.move(4, delta(aim, -30, -14));
    await t.up(4);
    await until(page, s => Math.abs(window.lab.walker.yaw - s.yaw) > .018, aimBefore);
    assert.equal((await state(page)).holding, true, 'releasing aim must not release the held spell');
    assert.equal(await page.evaluate(() => window.__touchCheck.bolts), 0, 'fire still charging');
    await t.up(3);
    await until(page, () => !window.lab.spells.cast.holding && window.__touchCheck.bolts > 0);
    assert.ok(await page.evaluate(() => window.__touchCheck.secondary >= 2), 'trusted secondary touch pointers were observed');
    log(name, 'two-finger aiming while charging; release fires a projectile');
    if (recording) { await page.waitForTimeout(600); await page.screencast.stop(); }

    await until(page, () => window.lab.spells.bolts.length === 0);
    await page.evaluate(() => { window.__touchCheck.bolts = 0; });
    await t.down(5, cast);
    await until(page, () => window.lab.spells.cast.holding && window.lab.spells.cast.charge > .015);
    await t.cancel();
    await until(page, () => !window.lab.spells.cast.holding);
    assert.equal(await page.evaluate(() => window.__touchCheck.bolts), 0, 'an OS-interrupted cast does not fire');
    assert.equal(await page.evaluate(() => visualViewport.scale), 1, 'two fingers do not zoom the game');
    await t.tap(control('jump'));
    await until(page, () => !window.lab.walker.grounded);
    await until(page, () => window.lab.walker.grounded);
    log(name, 'touch cancellation, stable zoom, and jump');

    await t.tap(slot(2));
    await until(page, () => window.lab.spells.cast.key === 'smite');
    await until(page, () => document.querySelector('[data-touch="cast"]').dataset.art === 'smite');
    await t.tap(control('book'));
    await page.locator(mobileBook).waitFor({ state: 'visible' });
    assert.equal((await state(page)).book, true);
    if (name === 'portrait') await shot(page, 'small_magic_touch_spellbook');
    const frost = page.locator(`${mobileBook} button[data-spell="frost"]`);
    await frost.scrollIntoViewIfNeeded();
    await t.tap(`${mobileBook} button[data-spell="frost"]`);
    await t.tap(`${mobileBook} .touch-book-primary`);
    await t.tap(`${mobileBook} button[data-slot="0"]`);
    await until(page, () => !window.lab.book.shown && window.lab.spells.cast.key === 'frost');
    const kept = JSON.parse(await page.evaluate(() => localStorage.getItem('small-magic.bar')));
    assert.equal(kept[0], 'frost', 'book binds the new spell to the selected slot');
    await t.tap(slot(2));
    await until(page, () => window.lab.spells.cast.key === 'smite');
    await t.tap(slot(1));
    await until(page, () => window.lab.spells.cast.key === 'frost');
    log(name, 'shortcut selection, touch spellbook, and durable binding');

    await t.tap(control('pause'));
    await page.locator(backToGame).waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('#lobby .page')?.textContent === '已暂停');
    await t.tap('#lobby button[data-do="controls"]');
    assert.match(await page.locator('#lobby .keys').textContent(), /左侧摇杆/);
    const back = page.locator('#lobby button[data-do="back"]');
    await back.scrollIntoViewIfNeeded();
    await t.tap('#lobby button[data-do="back"]');
    await t.tap('#lobby button[data-do="settings"]');
    const lookSlider = page.locator('#lobby button[data-do="touchlook"] .bar');
    await lookSlider.scrollIntoViewIfNeeded();
    const slider = await center(page, '#lobby button[data-do="touchlook"] .bar');
    await t.down(7, delta(slider, slider.w * .4, 0));
    await t.up(7);
    await until(page, () => JSON.parse(localStorage.getItem('small-magic.settings'))?.touchLook > 2);
    await back.scrollIntoViewIfNeeded();
    await t.tap('#lobby button[data-do="back"]');
    await page.locator(backToGame).scrollIntoViewIfNeeded();
    await t.tap(backToGame);
    await until(page, () => !document.body.classList.contains('menued'));
    assertNoLock(await state(page));
    assert.deepEqual(errors, []);
    log(name, 'pause, touch controls and saved sensitivity, resume, no JS errors');
    await t.tap(control('pause'));
    await t.tap(settings);
    const mode = page.locator(stickSetting);
    await mode.scrollIntoViewIfNeeded();
    assert.match(await mode.innerText(), /静态/);
    await t.tap(stickSetting);
    assert.match(await mode.innerText(), /动态/);
    await back.scrollIntoViewIfNeeded();
    await t.tap(backMenu);
    await page.locator(backToGame).scrollIntoViewIfNeeded();
    await t.tap(backToGame);
    await until(page, () => !document.body.classList.contains('menued'));
    await checkDynamicStick(page, t, name);
    log(name, 'dynamic stick, movement and cleanup');
  } finally { await t.cancel(); await context.close(); }
}

async function mouse() {
  const { context, page, errors } = await open({ width: 1366, height: 768 }, false);
  try {
    assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), false);
    await page.locator('#begin').click();
    await page.locator('#touch-controls').waitFor({ state: 'visible' });
    assertNoLock(await state(page));
    await shot(page, 'small_magic_mouse_touch');
    const before = await state(page);
    // Ordinary keyboard game shortcuts must not affect a mouse test of the phone layout.
    await page.keyboard.down('KeyW');
    await page.keyboard.press('Digit2');
    await page.keyboard.press('KeyP');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.keyboard.up('KeyW');
    const unchanged = await state(page);
    assert.ok(Math.hypot(unchanged.x - before.x, unchanged.z - before.z) < .05);
    assert.equal(unchanged.key, 'fire');
    assert.equal(await page.locator(backToGame).isVisible(), false);

    const move = await center(page, control('move'));
    await page.mouse.move(move.x, move.y);
    await page.mouse.down();
    await page.mouse.move(move.x, move.y - move.h * .40, { steps: 4 });
    await until(page, ({x,z}) => Math.hypot(window.lab.walker.feet.x-x, window.lab.walker.feet.z-z) > .35, before);
    await page.mouse.up();
    await until(page, () => window.lab.walker.speed < .15);

    const aim = { x: 710, y: 350 };
    await page.mouse.move(aim.x, aim.y);
    await page.mouse.down();
    await page.mouse.move(aim.x + 70, aim.y - 30, { steps: 6 });
    await page.mouse.up();
    await until(page, s => Math.abs(window.lab.walker.yaw - s.yaw) > .025, before);
    assert.equal(await page.evaluate(() => window.__touchCheck.bolts), 0);

    const cast = await center(page, control('cast'));
    await page.mouse.move(cast.x, cast.y);
    await page.mouse.down();
    await until(page, () => window.lab.spells.cast.holding && window.lab.spells.cast.charge > .025);
    const aimed = await state(page);
    await page.mouse.move(cast.x - 60, cast.y - 30, { steps: 5 });
    await until(page, s => Math.abs(window.lab.walker.yaw - s.yaw) > .025, aimed);
    assert.equal((await state(page)).holding, true);
    await page.mouse.up();
    await until(page, () => !window.lab.spells.cast.holding && window.__touchCheck.bolts > 0);

    await page.locator(slot(2)).click();
    await until(page, () => window.lab.spells.cast.key === 'smite');
    await page.locator(control('book')).click();
    await page.locator(mobileBook).waitFor({ state: 'visible' });
    await page.locator(mobileBook).getByRole('button', { name: '关闭', exact: true }).click();
    await until(page, () => !window.lab.book.shown);
    await page.locator(control('pause')).click();
    await page.locator(backToGame).waitFor({ state: 'visible' });
    await page.locator(backToGame).click();
    await until(page, () => !document.body.classList.contains('menued'));
    assertNoLock(await state(page));
    await page.locator(control('pause')).click();
    await page.locator(settings).click();
    await page.locator(stickSetting).click();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('small-magic.settings')).touchStick), 'dynamic');
    await page.reload();
    await page.locator('#begin').click({timeout: 90000});
    await page.locator('#touch-controls[data-stick-mode="dynamic"]').waitFor({ state: 'visible' });
    await checkDynamicStick(page, {
      async down(_, p) { await page.mouse.move(p.x, p.y); await page.mouse.down(); },
      async move(_, p) { await page.mouse.move(p.x, p.y, { steps: 4 }); },
      async up() { await page.mouse.up(); },
    }, 'mouse');
    await page.locator(control('pause')).click();
    await page.locator(settings).click();
    await page.locator('#lobby button[data-do="defaults"]').click();
    assert.match(await page.locator(stickSetting).innerText(), /静态/);
    await page.locator(backMenu).click();
    await page.locator(backToGame).click();
    await page.locator('#touch-controls[data-stick-mode="static"] [data-touch="move"]').waitFor({state: 'visible'});
    assert.equal(await page.locator(control('move')).evaluate(el => getComputedStyle(el).opacity), '1');
    assert.deepEqual(errors, []);
    log('mouse', 'phone HUD, aim and spells, settings reload, both stick modes, restore defaults');
  } finally { await context.close(); }
}

try {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  if (!only || only === 'portrait') await mobile('portrait', { width: 390, height: 844 });
  if (!only || only === 'landscape') await mobile('landscape', { width: 667, height: 375 });
  if (!only || only === 'mouse') await mouse();
  console.log('all pass');
} finally { await b.close(); }
