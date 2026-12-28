// node tools/mua-thu.mjs [http://localhost:4829/]  -> mua thử từ trang chủ tới đặt hàng, trên Chromium 1440 và WebKit 390
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:4829/', shots = process.argv[3];
const digits = s => s.replace(/\D/g, '');

async function run(engine, w, h) {
  const out = [], mobile = w < 800, b = await pw[engine].launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile, locale: 'vi-VN' });
  ctx.setDefaultTimeout(5000); const p = await ctx.newPage(), links = new Map();
  p.on('console', m => m.type() === 'error' && out.push(`console: ${m.text()} @ ${p.url()}`)); p.on('pageerror', e => out.push(`lỗi JS: ${e.message} @ ${p.url()}`));
  p.on('response', r => r.status() >= 400 && out.push(`${r.status()} ${r.url()}`));
  const ok = (c, m) => c || out.push(m), T = s => p.locator(s).filter({ visible: true });
  let n = 0;
  const look = async name => { await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h1: [...document.querySelectorAll('h1')].filter(x => x.checkVisibility()).length,
      hrefs: [...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)),
      bad: [...document.images].filter(i => i.complete && i.src && !i.naturalWidth).map(i => i.src) }));
    ok(r.over <= 0, `${name}: tràn ngang ${r.over}px`); ok(r.h1 === 1, `${name}: ${r.h1} thẻ h1`); r.bad.forEach(x => out.push(`${name}: ảnh hỏng ${x}`)); r.hrefs.forEach(x => links.set(x, name));
    if (shots) await p.screenshot({ path: `${shots}/${engine}-${w}-${++n}-${name}.png` }); };
  const step = async (name, f) => { try { await f(); } catch (e) { out.push(`KẸT ở "${name}": ${e.message.split('\n').slice(0, 3).join(' ')} @ ${p.url()}`); } };
  const stored = () => p.evaluate(() => JSON.parse(localStorage.klCart || '[]'));
  const go = u => p.goto(base + u);

  await step('trang chủ', async () => { await go('index.html'); await look('trang-chu'); await T('main a[href*="loai=sofa"]').first().click(); await p.waitForURL(/danh-muc\.html\?loai=sofa/); });
  await step('danh mục', async () => { await look('danh-muc-sofa');
    const y = await p.evaluate(() => (scrollTo(0, 500), scrollY)); await p.waitForTimeout(300);
    await T('main a[href*="san-pham.html"]').first().evaluate(a => a.click()); await p.waitForURL(/san-pham/); await p.waitForTimeout(400); await p.goBack(); await p.waitForURL(/danh-muc/); await p.waitForTimeout(700);
    const y2 = await p.evaluate(() => scrollY); ok(Math.abs(y - y2) < 80, `Back từ sản phẩm: cuộn ${y} thành ${y2}`); });
  await step('sản phẩm, đổi màu', async () => { await go('san-pham.html?mon=sofa-vang'); await look('san-pham');
    const pic = () => p.evaluate(() => { const i = [...document.querySelectorAll('main .sp-pic img')].filter(i => i.checkVisibility()).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; return i.currentSrc; });
    const a = await pic(), t = T('main [data-tone]').nth(1), name = await t.getAttribute('data-tone'); await t.click(); await p.waitForTimeout(700); ok(a !== await pic(), 'đổi màu mà ảnh chính không đổi');
    await T('main [data-add="sofa-vang"]').first().click(); await p.waitForTimeout(400); const c = await stored(); ok(c.length === 1 && c[0][0] === `sofa-vang|${name}`, `giỏ sai màu: ${JSON.stringify(c)} thay vì ${name}`);
    await p.reload(); await p.waitForTimeout(400); ok((await stored()).length === 1, 'tải lại trang mất giỏ'); });
  await step('tìm kiếm', async () => { await T('[data-open=search]').first().click(); await p.fill('#q', 'ghế dưới 10 triệu'); await p.waitForTimeout(400); await T('a[href*="tim="]').first().click(); await p.waitForURL(/danh-muc\.html\?tim=/); await look('tim-kiem');
    const prices = (await T('main .price').allInnerTexts()).map(s => +digits(s.split('₫')[0])); ok(prices.length > 0 && prices.every(x => x <= 1e7), `tìm dưới 10 triệu ra ${prices}`); });
  let total;
  await step('giỏ', async () => { await T('[data-open=cart]').first().click(); await p.waitForTimeout(500); await look('gio'); total = await p.locator('#cart .total dd').innerText(); ok(digits(total) === '13900000', `giỏ ghi ${total}`);
    await T('#cart a[href*="thanh-toan"], #cart #order').first().click(); await p.waitForURL(/thanh-toan/); });
  await step('thanh toán', async () => { await look('thanh-toan'); const body = await p.locator('body').innerText();
    for (const x of ['13.900.000', '4.170.000', '9.730.000']) ok(body.includes(x), `thanh toán thiếu số ${x}`);
    const send = p.locator('main button[type=submit]').filter({ visible: true }).first(); await send.click(); await p.waitForTimeout(300);
    ok(await p.locator('[aria-invalid=true]').count() > 0, 'gửi trống mà không báo lỗi'); ok(await p.evaluate(() => document.activeElement.matches('input,select,textarea')), 'không đưa con trỏ về ô lỗi'); await look('thanh-toan-loi');
    await p.locator('[autocomplete~=name]').first().fill('Nguyễn Thử'); await p.locator('[type=tel]').first().fill('+84 912 345 678');
    for (const s of await T('main select').all()) if (!await s.inputValue()) await s.selectOption({ index: 1 });
    for (const i of await T('main input[required]:not([type=radio]):not([type=checkbox]), main textarea[required]').all()) if (!await i.inputValue()) await i.fill('12 Phố Thử');
    await p.reload(); await p.waitForTimeout(500); ok(await p.locator('[autocomplete~=name]').first().inputValue() === 'Nguyễn Thử', 'tải lại mất thông tin đã nhập');
    await p.locator('main button[type=submit]').filter({ visible: true }).first().click(); await p.waitForTimeout(900); await look('da-dat');
    ok((await stored()).length === 0, 'đặt xong mà giỏ chưa trống'); ok(/13\.900\.000|4\.170\.000/.test(await p.locator('main').innerText()), 'trang xác nhận không ghi số tiền'); });
  await step('hỗ trợ', async () => { await go('ho-tro.html#showroom'); await look('ho-tro'); });
  await step('trường hợp lạ', async () => { for (const u of ['san-pham.html?mon=khong-co', 'danh-muc.html?loai=khong-co', 'danh-muc.html?tim=zzzz', 'thanh-toan.html']) { await go(u); await look(u.replace(/\W+/g, '-')); ok(await T('main a[href], main button').count() > 0, `${u}: không có lối ra`); } });
  if (!mobile) for (const [u, from] of links) { const [page, id] = u.split('#'), r = await ctx.request.get(page); if (!r.ok()) out.push(`link hỏng ${u} (ở ${from})`);
    else if (id && !(await r.text()).includes(`id="${id}"`)) out.push(`không có mục #${id}: ${u} (ở ${from})`); }
  await b.close(); return `${engine} ${w}: ${out.length ? out.length + ' lỗi\n  ' + [...new Set(out)].join('\n  ') : 'đạt'}`;
}
console.log((await Promise.all([run('chromium', 1440, 900), run('webkit', 390, 844)])).join('\n'));
