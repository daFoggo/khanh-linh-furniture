// node tools/test-san-pham.mjs [http://localhost:4829/]  -> đường mua ở trang sản phẩm, mã món sai, giỏ cũ, và phép tính ngày giao, phí giao, tiền cọc
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:4829/', at = (f, q = '') => `${base}${f}${q}`;
const out = [], ok = (c, m) => out.push([c ? 'ok' : 'FAIL', m]);
const b = await chromium.launch();

async function open(w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(4000);
  const p = await ctx.newPage(), errors = [];
  p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', e => errors.push(e.message));
  return { p, errors, ctx };
}
const cartText = async p => { if (!await p.locator('#cart[open]').count()) await p.click('.cart-btn'); await p.waitForSelector('#cart[open]'); return p.locator('#cart').innerText(); };
const money = (s, label) => +(s.match(new RegExp(label + '[^₫]*?(\\d{1,3}(?:\\.\\d{3})+)'))?.[1] || '0').replace(/\D/g, '');

// 1. Trang chủ -> trang sản phẩm -> đổi màu -> thêm vào giỏ -> giỏ đúng màu, đúng ảnh -> tải lại vẫn còn
{
  const { p, errors, ctx } = await open(1440, 900);
  await p.goto(at('index.html')); await p.waitForTimeout(300);
  const link = p.locator('a[href*="san-pham.html?mon="]:visible').first();
  if (await link.count()) { const name = (await link.innerText()).trim(); await link.click(); await p.waitForSelector('#sp-name');
    ok(/san-pham\.html\?mon=/.test(p.url()) && (await p.locator('#sp-name').innerText()).trim() === name, `trang chủ -> trang sản phẩm "${name}"`);
  } else ok(false, 'trang chủ không có liên kết nào tới san-pham.html?mon=');

  await p.goto(at('san-pham.html', '?mon=sofa-vang')); await p.waitForSelector('.sp-buy .buy');
  const top = await p.evaluate(() => ({ h1: document.querySelector('#sp-name').innerText, price: document.querySelector('.sp-tray .price').innerText,
    buy: document.querySelector('.sp-buy .buy').getBoundingClientRect().bottom, tones: document.querySelectorAll('.sp-tones [data-tone]').length,
    facts: document.querySelector('.sp-tray .qv-facts').getBoundingClientRect().bottom, first: document.querySelector('.sp-pic img').getAttribute('fetchpriority') }));
  ok(top.h1 === 'Sofa Nghệ 2 chỗ' && /13\.900\.000/.test(top.price), 'tên và giá hiện đúng');
  ok(top.buy <= 900 && top.facts <= 900, `1440x900: thông tin giao hàng và nút mua nằm trong màn hình đầu (nút mua kết thúc ở ${Math.round(top.buy)}px)`);
  ok(top.tones === 5, `5 màu chọn được (thấy ${top.tones})`);
  ok(top.first === 'high', 'ảnh chính được ưu tiên tải');
  const file = await p.evaluate(() => tone(by['sofa-vang'], 'Kem')[3].f);
  await p.click('.sp-tones [data-tone="Kem"]');
  await p.waitForFunction(f => document.querySelector('.sp-pic img').currentSrc.includes(f), file).then(() => ok(true, `đổi màu: ảnh chính thành ảnh màu kem (${file})`), () => ok(false, 'đổi màu: ảnh chính không đổi sang ảnh màu kem'));
  ok(await p.locator('#sp-tone').innerText() === 'Kem' && await p.locator('.sp-tones [aria-pressed=true]').getAttribute('data-tone') === 'Kem', 'đổi màu: nhãn và nút màu đang chọn là Kem');
  await p.click('.sp-buy .buy'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => JSON.stringify([...cart])) === '[["sofa-vang|Kem",1]]', 'thêm vào giỏ: giỏ có 1 Sofa Nghệ màu kem');
  let t = await cartText(p);
  ok(/màu kem/i.test(t) && await p.locator(`#cart-list img[src*="${file}"]`).count() === 1, 'giỏ ghi màu kem và dùng ảnh màu kem');
  ok(money(t, 'Thành tiền') === 13900000 && /Miễn phí/.test(t), 'giỏ: đơn từ 5 triệu miễn phí giao, thành tiền 13.900.000 ₫');
  await p.reload(); await p.waitForSelector('.sp-buy .buy'); t = await cartText(p);
  ok(/màu kem/i.test(t) && await p.evaluate(() => localStorage.klCart) === '[["sofa-vang|Kem",1]]', 'tải lại trang: giỏ vẫn giữ món và màu');

  // 2. Đơn dưới 5 triệu có dòng phí 200.000 ₫, cọc tính trên tiền hàng
  await p.evaluate(() => { localStorage.klCart = '[["den-cau|Đen",1]]'; }); await p.reload(); await p.waitForSelector('.sp-buy .buy'); t = await cartText(p);
  ok(money(t, 'Giao và lắp nội thành') === 200000 && money(t, 'Thành tiền') === 1490000 && money(t, 'Cọc 30% tiền hàng') === 387000 && money(t, 'trả nốt') === 1103000,
    'giỏ 1.290.000 ₫: phí 200.000 ₫, thành tiền 1.490.000 ₫, cọc 387.000 ₫, trả nốt 1.103.000 ₫');

  // 3. Giỏ cũ có màu đã bỏ và món đã bỏ: không lỗi, màu lạ về màu gốc, món lạ bị loại
  await p.evaluate(() => { localStorage.klCart = '[["sofa-vang|Tím",1],["khong-co|",2],["sofa-vang|Kem",1],["sofa-vang|Vàng nghệ",2],"rác"]'; }); await p.reload(); await p.waitForSelector('.sp-buy .buy');
  ok(await p.evaluate(() => JSON.stringify([...cart])) === '[["sofa-vang|Vàng nghệ",3],["sofa-vang|Kem",1]]', 'giỏ cũ: màu không còn về màu gốc, món không còn bị loại');

  // 4. Mã món sai hoặc thiếu
  for (const q of ['?mon=khong-co', '']) { await p.goto(at('san-pham.html', q)); await p.waitForSelector('#sp-name');
    ok(await p.locator('#sp-name').innerText() === 'Không tìm thấy món này' && await p.locator('.sp-none a[href*="danh-muc.html"]').count() === 1 && await p.locator('[aria-labelledby="h-more"] article').count() > 0,
      `mã món sai (${q || 'không có mã'}): có lời báo, đường về danh mục và vài món gợi ý`); }

  // 5. Ngày giao (giờ Việt Nam), phí giao và tiền cọc: tính ở một chỗ trong app.js
  const vn = (y, m, d, h) => Date.UTC(y, m - 1, d, h - 7), days = ms => p.evaluate(ms => when(ms).match(/\d+\/\d+/g).join(' - '), ms);
  for (const [label, ms, want] of [
    ['thứ Sáu 25/12/2026 10:00', vn(2026, 12, 25, 10), '28/12 - 30/12'],
    ['thứ Sáu 25/12/2026 16:30 (sau giờ chốt)', vn(2026, 12, 25, 16.5), '29/12 - 31/12'],
    ['thứ Bảy 26/12/2026 17:00 (sau giờ chốt, hôm sau là Chủ nhật)', vn(2026, 12, 26, 17), '30/12 - 2/1'],
    ['thứ Năm 31/12/2026 10:00 (trước ngày 1/1)', vn(2026, 12, 31, 10), '4/1 - 6/1'],
    ['thứ Hai 1/2/2027 10:00 (trước Tết 3/2 đến 11/2)', vn(2027, 2, 1, 10), '12/2 - 15/2'],
    ['thứ Ba 2/2/2027 17:00 (sát Tết, sau giờ chốt)', vn(2027, 2, 2, 17), '15/2 - 17/2'],
  ]) { const got = await days(ms); ok(got === want, `đặt ${label}: nhận ${got}${got === want ? '' : `, phải là ${want}`}`); }
  const pay = await p.evaluate(() => [4999000, 5000000, 5001000].map(g => [fee(g), ...split(g)]));
  ok(JSON.stringify(pay) === '[[200000,1500000,3699000],[0,1500000,3500000],[0,1500000,3501000]]', `tiền hàng 4.999.000 / 5.000.000 / 5.001.000 ₫: [phí, cọc, trả nốt] = ${JSON.stringify(pay)}`);
  ok(await p.evaluate(() => fee(0)) === 0, 'giỏ trống không có phí giao');
  ok(!errors.length, `không có lỗi trong console${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// 6. Điện thoại: nút mua luôn bấm được, kể cả khi chưa cuộn
{
  const { p, errors, ctx } = await open(390, 844);
  await p.goto(at('san-pham.html', '?mon=ghe-den')); await p.waitForSelector('.sp-bar.on .buy');
  const r = await p.locator('.sp-bar .buy').boundingBox();
  ok(r.y + r.height <= 844 && r.height >= 44, `390x844: thanh mua ở đáy màn hình ngay khi mở trang (nút cao ${Math.round(r.height)}px)`);
  await p.click('.sp-tones [data-tone="Trắng"]'); await p.waitForTimeout(300); await p.click('.sp-bar .buy'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => JSON.stringify([...cart])) === '[["ghe-den|Trắng",1]]', 'điện thoại: đổi màu rồi mua bằng thanh mua, giỏ có đúng màu trắng');
  await p.locator('.sp-buy .buy').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  ok(await p.locator('.sp-bar.on').count() === 0, 'điện thoại: thanh mua ẩn khi nút mua chính đang ở trên màn hình');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'điện thoại: trang không tràn ngang');
  ok(!errors.length, `điện thoại: không có lỗi trong console${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// 7. Thanh mua trên điện thoại không cắt chữ, có tên vùng
for (const w of [320, 390]) for (const [q, top] of [['sofa-vang', 'Màu vàng nghệ'], ['ban-tra-tron', 'Bàn trà Đĩa'], ['den-dong', 'Đèn bàn Chuông']]) {
  const { p, ctx } = await open(w, 844); await p.goto(at('san-pham.html', '?mon=' + q)); await p.waitForSelector('.sp-bar.on');
  const r = await p.evaluate(() => { const b = document.querySelector('.sp-bar'); return { cut: [...b.querySelectorAll('p, p *, .btn')].filter(e => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length,
    lines: b.querySelector('p').innerText.split('\n').map(s => s.trim()).filter(Boolean), name: b.getAttribute('role') + ' ' + b.ariaLabel }; });
  ok(!r.cut && r.lines.length === 2 && r.lines[0] === top && /₫$/.test(r.lines[1]) && r.name === 'region Mua nhanh', `${w}: thanh mua "${r.lines.join(' / ')}", không cắt chữ, vùng "Mua nhanh"`); await ctx.close(); }

// 8. Màu: địa chỉ sai được sửa, tim theo màu, ảnh chậm và ảnh hỏng đều có lời báo
{
  const { p, ctx } = await open(1440, 900), note = () => p.locator('#sp-tone-note').innerText();
  await p.goto(at('san-pham.html', '?mon=sofa-vang&mau=tim')); await p.waitForSelector('#sp-tone'); ok(!/mau=/.test(p.url()), 'mau= không có thật: bỏ khỏi địa chỉ');
  await p.click('.sp-stage .like'); await p.click('.sp-tones [data-tone="Kem"]'); await p.waitForTimeout(300);
  ok(await p.getAttribute('.sp-stage .like', 'aria-pressed') === 'false', 'đã lưu màu gốc, đổi sang kem: tim chưa sáng'); await p.click('.sp-stage .like');
  ok(await p.evaluate(() => localStorage.klLiked) === '["sofa-vang|Kem"]' && await p.getAttribute('.sp-stage .like', 'aria-pressed') === 'true', 'bấm tim: lưu đúng màu kem');
  const [slow, bad] = await p.evaluate(() => ['Xanh rêu', 'Xám'].map(n => tone(by['sofa-vang'], n)[3].f));
  await p.route(`**/*${slow}*`, async r => { await new Promise(d => setTimeout(d, 900)); await r.continue().catch(() => {}); }); await p.route(`**/*${bad}*`, r => r.abort());
  await p.goto(at('san-pham.html', '?mon=sofa-vang')); await p.click('.sp-tones [data-tone="Xanh rêu"]'); await p.waitForTimeout(500); const wait = await note(); await p.waitForTimeout(1200);
  ok(wait === 'Đang tải ảnh màu xanh rêu…' && /^Màu này/.test(await note()), `ảnh màu về chậm: "${wait}", về rồi thì trả lại câu cũ`);
  await p.click('.sp-tones [data-tone="Xám"]'); await p.waitForTimeout(600); ok(/^Chưa tải được ảnh màu xám/.test(await note()), `ảnh màu hỏng: "${await note()}"`);
  ok((await p.locator('main').innerText()).match(/bảo hành/gi).length <= 3, 'bảo hành không lặp trong khay mua');
  await p.clock.setFixedTime(new Date('2027-01-05T10:00:00+07:00')); await p.goto(at('san-pham.html', '?mon=den-dong')); ok(!/31\/12|Giá giảm áp dụng/.test(await p.locator('.sp-tray').innerText()), 'qua hạn giảm giá: không còn câu hạn');
  await ctx.close();
}

// 9. Lề ngoài đúng --pad, ảnh nhỏ hỏng thì ô trống
for (const w of [390, 1024, 1440]) for (const [u, s] of [['san-pham.html?mon=sofa-vang', '.sp-stage, .sp-top, .sp-story, .sp-sec'], ['ho-tro.html', 'main > section, .bay']]) {
  const { p, ctx } = await open(w, 844); await p.goto(at(u.split('?')[0], '?' + (u.split('?')[1] || ''))); await p.waitForTimeout(300);
  const r = await p.evaluate(s => { const m = document.querySelector('main').getBoundingClientRect(), i = document.createElement('i'); i.style.cssText = 'position:absolute;width:var(--pad)'; document.body.append(i); const pad = i.offsetWidth;
    return [...document.querySelectorAll(s)].filter(e => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map(e => e.getBoundingClientRect()).filter(q => q.left < m.left + pad - .6 || q.right > m.right - pad + .6).length; }, s);
  ok(!r, `${w}: ${u.split('.')[0]}, khối màu nằm đúng lề`); await ctx.close(); }
{ const { p, ctx } = await open(1440, 900); await p.goto(at('san-pham.html', '?mon=sofa-vang')); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('main > #truoc-khi-dat').length === 1 && document.querySelectorAll('.helps a').length === 4 && [...document.querySelectorAll('.helps use')].every(u => document.querySelector(u.getAttribute('href')))), 'khối Trước khi bạn đặt: dùng facts() chung, đủ biểu tượng'); await ctx.close(); }
{ const { p, ctx } = await open(390, 844); await p.route(/\.(webp|png|jpe?g|avif)/, r => r.abort()); await p.goto(at('san-pham.html', '?mon=sofa-vang')); await p.waitForTimeout(400);
  ok(await p.evaluate(() => [...document.querySelectorAll('.sp-views img, .sp-tones img')].every(i => getComputedStyle(i).opacity === '0')), 'ảnh nhỏ hỏng: không hiện hình vỡ'); await ctx.close(); }
await b.close();
for (const [s, m] of out) console.log(s.padEnd(5), m);
const bad = out.filter(o => o[0] === 'FAIL').length;
console.log(`\n${bad} FAIL, ${out.length - bad} ok`);
process.exit(bad ? 1 : 0);
