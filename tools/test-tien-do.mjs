// node tools/test-tien-do.mjs [http://localhost:4829/]  -> thanh miễn phí giao trong giỏ, dấu chờ, vùng bấm và góc chân trang
import { chromium, webkit } from 'playwright'; import fs from 'fs'; import path from 'path';
const base = process.argv[2] || 'http://localhost:4829/', shots = process.argv[3], bad = []; let n = 0;
const ok = (c, m) => { n++; c || bad.push(m); };
const run = async (engine, w, h, opt = {}) => { const b = await engine.launch(), c = await b.newContext({ viewport: { width: w, height: h }, ...opt }), p = await c.newPage(), at = `${engine.name()} ${w}${opt.reducedMotion ? ' giảm chuyển động' : ''}`;
  p.on('pageerror', e => ok(false, `${at}: lỗi JS ${e.message}`)); p.setDefaultTimeout(8000);
  await p.goto(base + 'mau.html');
  // Đặt giá món thử để chạm đúng ngưỡng
  const cart = async goods => { await p.evaluate(g => { cart.clear(); if (g) { const x = P.find(p => !tones(p)?.length) || P[0]; x.p = g; cart.set(x.k, 1); } drawCart(); }, goods); await p.waitForTimeout(500);
    return p.evaluate(() => { const e = document.querySelector('#cart-free'), i = e.querySelector('i'), s = getComputedStyle(i, '::before'); return { hidden: !e.checkVisibility(), full: e.classList.contains('full'), text: e.innerText, part: parseFloat(s.width) / i.clientWidth, over: e.scrollWidth - e.clientWidth, lech: i.getBoundingClientRect().right - (document.querySelector("#cart-foot .total dd")?.getBoundingClientRect().right ?? 0) }; }); };
  await p.evaluate(() => document.querySelector('.cart-btn').click()); await p.waitForTimeout(500);
  ok((await cart(0)).hidden, `${at}: giỏ trống vẫn hiện thanh`);
  let r = await cart(2e6); ok(!r.hidden && !r.full && /3\.000\.000/.test(r.text) && Math.abs(r.part - .4) < .02, `${at}: 2 triệu ${JSON.stringify(r)}`); ok(r.over <= 0, `${at}: tràn ngang`); ok(Math.abs(r.lech) < 1, `${at}: thanh lệch cột giá ${r.lech}px`);
  if (shots) await p.screenshot({ path: `${shots}/gio-40-${engine.name()}-${w}.png` });
  r = await cart(4999000); ok(!r.full && /1\.000\s₫/.test(r.text), `${at}: thiếu 1.000 đồng ${JSON.stringify(r)}`);
  r = await cart(5e6); ok(r.full && /miễn phí/.test(r.text) && r.part > .99, `${at}: đúng 5 triệu ${JSON.stringify(r)}`);
  if (shots) await p.screenshot({ path: `${shots}/gio-du-${engine.name()}-${w}.png` });
  r = await cart(2e7); ok(r.full && r.part > .99, `${at}: 20 triệu ${JSON.stringify(r)}`);
  await p.evaluate(() => document.querySelector('#cart').close());
  const f = await p.evaluate(() => ({ low: [...document.querySelectorAll('.foot-links a')].filter(a => a.getBoundingClientRect().height < 44).length, r: getComputedStyle(document.querySelector('.foot')).borderTopLeftRadius, xl: getComputedStyle(document.documentElement).getPropertyValue(innerWidth < 800 ? '--radius-2xl' : '--radius-4xl').trim() }));
  ok(!f.low, `${at}: ${f.low} liên kết chân trang thấp hơn 44px`); ok(f.r === f.xl, `${at}: góc chân trang ${f.r}, token ${f.xl}`);
  const a = await p.evaluate(() => getComputedStyle(document.querySelector('.loader'), '::before').animationName); ok(opt.reducedMotion ? a === 'breathe' : /hop/.test(a), `${at}: dấu chờ chạy ${a}`);
  ok(await p.evaluate(() => document.querySelectorAll('[data-m=muc] a').length) === 5, `${at}: trang mẫu thiếu mục lục hỗ trợ`);
  await p.locator('[data-open=loc]').click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); ok(await p.locator('#loc').isVisible(), `${at}: trang mẫu không mở được hộp lọc`);
  const mep = await p.evaluate(() => [...document.querySelectorAll('#loc .grp > *')].map(e => Math.round(e.getBoundingClientRect().left))); ok(new Set(mep).size === 1, `${at}: hộp lọc lệch mép ${mep}`);
  // Đáy hộp lọc: chưa lọc thì một nút hết hàng; đã lọc thì hai nút cùng cao, tỉ lệ 1:2, cách 12px
  const day = () => p.evaluate(() => [...document.querySelectorAll('.loc-foot button')].filter(e => e.checkVisibility()).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.width, r.height, e.scrollWidth - e.clientWidth].map(Math.round); }));
  ok((await day()).length === 1, `${at}: chưa lọc mà vẫn có nút Bỏ hết`); ok(await p.evaluate(() => document.activeElement.id === 'h-loc'), `${at}: mở hộp mà con trỏ không ở tên hộp`);
  await p.locator('#loc .chip').first().click(); const [x, y] = await day(); ok(y && x[2] === y[2] && Math.abs(y[1] / x[1] - 2) < .05 && y[0] - x[0] - x[1] === 12 && x[3] <= 0, `${at}: đáy hộp lọc ${JSON.stringify([x, y])}`);
  if (shots) await p.screenshot({ path: `${shots}/loc-${engine.name()}-${w}.png` });
  if (shots) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); for (const k of ['muc', 'cho']) await p.locator(`[data-m=${k}]`).screenshot({ path: `${shots}/${k}-${engine.name()}-${w}.png` }); await p.locator('.foot').screenshot({ path: `${shots}/foot-${engine.name()}-${w}.png` }); }
  await b.close(); };
await Promise.all([run(chromium, 1440, 900), run(chromium, 320, 640, { reducedMotion: 'reduce' }), run(webkit, 390, 844)]);
ok(/^ {2}footer:\n(?: {4}.*\n)*? {4}rounded: "\{rounded\.4xl\}"/m.test(fs.readFileSync(path.join(import.meta.dirname, '../design/DESIGN.md'), 'utf8').replace(/\r/g, '')), 'DESIGN.md: góc footer khác CSS');
console.log(bad.length ? bad.join('\n') : 'đạt', `\n${n - bad.length}/${n} điều kiện đạt`); process.exitCode = bad.length ? 1 : 0;
