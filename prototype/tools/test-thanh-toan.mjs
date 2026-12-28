// node tools/test-thanh-toan.mjs   (cần máy chủ thử ở localhost:4829; KL_URL để đổi địa chỉ)
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.KL_URL || 'http://localhost:4829/', b = await chromium.launch();
try {
  const c = await b.newContext({ timezoneId: 'Asia/Ho_Chi_Minh' }), p = await c.newPage(), errs = [], sent = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  p.on('request', r => r.method() !== 'GET' && sent.push(r.url()));
  await p.clock.setFixedTime(new Date('2026-12-25T10:00:00+07:00')); // thứ Sáu; Chủ nhật 27/12 và 1/1 không giao
  await p.goto(url + 'thanh-toan.html'); await p.evaluate(() => localStorage.klCart = '[["ghe-den|Đen",1]]'); await p.reload();
  const txt = async id => (await p.textContent('#' + id)).replace(/\s/g, ' '), dates = () => p.locator('.disc b').allTextContents();
  const view = () => p.getAttribute('#top', 'data-view');

  // Tổng tiền quanh mốc miễn phí giao
  const goods = v => p.evaluate(v => { by['ghe-den'].p = v; drawCart(); render(); }, v);
  await p.selectOption('#tinh', { label: 'Hà Nội, nội thành' });
  assert.deepEqual(await dates(), ['28/12', '29/12', '30/12']);
  for (const [v, f, total] of [[4999000, '200.000 ₫', '5.199.000 ₫'], [5000000, 'Miễn phí', '5.000.000 ₫'], [5001000, 'Miễn phí', '5.001.000 ₫']]) {
    await goods(v); assert.equal(await txt('v-fee'), f); assert.equal(await txt('v-total'), total);
    const [coc, du, dep] = await p.evaluate(v => [bill(v, 'in'), bill(v, 'in', true), split(v)[0]], v);
    assert.equal(coc.now, dep); assert.equal(coc.now + coc.rest, coc.total); assert.equal(du.now, du.total); assert.equal(du.rest, 0);
    assert.ok((await txt('go')).includes(await txt('v-now')), 'nút ghi đúng số tiền trả hôm nay');
  }

  // Đổi tỉnh: phí thành "báo trước", ngày dài hơn, tiền cọc giữ nguyên
  await goods(4999000); const coc = await txt('v-now');
  await p.selectOption('#tinh', { label: 'Đà Nẵng' });
  assert.equal(await txt('v-fee'), 'Báo trước khi giao'); assert.equal(await txt('v-total'), '4.999.000 ₫'); assert.equal(await txt('v-now'), coc);
  assert.match(await txt('v-rest'), /\+ phí giao$/); assert.deepEqual(await dates(), ['31/12', '2/1', '4/1', '5/1']);

  // Số điện thoại
  const wrong = await p.evaluate(() => [['0912 345 678', 1], ['+84 912 345 678', 1], ['84912345678', 1], ['+84 0912.345.678', 1], ['024 3754 1234', 1], ['', 0], ['0912 34', 0], ['0912 345 6789', 0], ['1912345678', 0], ['09123abc78', 0]]
    .filter(([v, ok]) => !CHECK.sdt(v) !== !!ok).map(x => x[0]));
  assert.deepEqual(wrong, []);

  // Gửi khi thiếu: báo cạnh ô, đưa tới ô sai đầu tiên, giỏ còn nguyên. Tải lại thì chữ đã điền vẫn còn
  await p.fill('#sdt', '0912 34'); await p.click('#go');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'ten'); assert.equal(await txt('sdt-h'), 'Số di động có 10 chữ số, đang có 6');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.klCart).length), 1);
  await p.fill('#ten', 'Trần Minh Anh'); await p.fill('#sdt', '+84 912 345 678'); await p.fill('#phuong', 'Hải Châu'); await p.fill('#duong', '<b>1</b> Bạch Đằng');
  await p.check('[value=du]'); await p.locator('.day').nth(2).click(); await p.reload();
  assert.equal(await p.inputValue('#ten'), 'Trần Minh Anh'); assert.ok(await p.isChecked('[value=du]'));
  assert.equal(await p.evaluate(() => $$('#days input').findIndex(i => i.checked)), 2);

  // Đặt xong mới xóa giỏ, tải lại vẫn thấy đơn, không có gì được gửi đi
  // Ghi chú quá dài: báo, không cắt lặng lẽ. Mất mạng: báo, giữ mọi ô và giỏ. Có mạng lại thì gửi được
  const done = () => p.waitForSelector('[data-view=done]');
  await p.fill('#ghi', 'a'.repeat(400)); await p.click('#go'); assert.equal(await txt('ghi-h'), 'Ghi chú tối đa 300 ký tự, đang có 400'); await p.fill('#ghi', '');
  await c.setOffline(true); await p.click('#go'); assert.equal(await p.getAttribute('#go', 'aria-disabled'), 'true'); assert.equal(await p.locator('#go .spinner').count(), 1);
  await p.waitForSelector('#go-msg:not(:empty)'); assert.equal(await txt('go-msg'), 'Chưa gửi được đơn. Kiểm tra mạng rồi bấm lại, hoặc gọi 0900 000 000.');
  assert.equal(await p.getAttribute('#go', 'aria-disabled'), null); assert.equal(await p.inputValue('#ten'), 'Trần Minh Anh'); assert.equal(await p.evaluate(() => cart.size), 1);
  await c.setOffline(false); await p.click('#go'); await done(); assert.equal(await txt('go-msg'), ''); assert.equal(await p.evaluate(() => document.activeElement.id), 'h-done');
  assert.equal(await p.evaluate(() => cart.size), 0);
  await p.reload(); assert.equal(await view(), 'done');
  for (const t of ['0912 345 678', '<b>1</b> Bạch Đằng', '4/1']) assert.ok((await p.textContent('#done')).includes(t), t);
  assert.match(await p.textContent('.ma'), /^Mã đơn KL\d{6}$/); assert.equal(await p.locator('#lines img').count(), 1); assert.equal(await p.locator('#lines button').count(), 0);
  assert.ok(!/và lắp/.test(await p.textContent('.next')), 'nơi khác: không hứa lắp');

  // Thêm món mới: đơn vừa đặt vẫn còn, xem lại được rồi quay về đặt tiếp
  await p.evaluate(() => { cart.set('ghe-den|Đen', 1); drawCart(); }); await p.waitForSelector('#see-last');
  assert.equal(await view(), 'form'); await p.click('#see-last'); assert.equal(await view(), 'done'); await p.click('#new-order'); assert.equal(await view(), 'form');
  // Bỏ món cuối trong giỏ: về đơn vừa đặt. Không có đơn nào thì về màn trống, focus nằm trong trang
  await p.evaluate(() => { sessionStorage.clear(); }); await p.reload(); await p.click('[data-open=cart].link'); await p.click('[data-del]'); await p.click('#cart [data-close]');
  await p.waitForFunction(() => document.activeElement.id === 'top'); assert.equal(await view(), 'empty');

  // Đơn lưu bị hỏng: không vỡ trang, bỏ đơn hỏng
  for (const bad of ['{}', '5', '"x"', '{"ma":"KL1","d":{},"day":1,"n":1,"goods":1,"items":[]}', '{"ma":"KL1","d":{"ten":"a","sdt":"0912345678","tinh":"x","phuong":"y","duong":"z","ghi":""},"day":20815,"z":"in","n":1,"goods":1,"items":[["khong-co|",1]]}']) {
    await p.evaluate(v => { sessionStorage.klDon = v; }, bad); await p.reload(); assert.equal(await view(), 'empty', bad); assert.ok(await p.locator('.none h1').isVisible()); }

  // Đơn dài: laptop thấp thì nút không đè lên dòng tiền, máy 600 thì mũi tên không rớt hàng. Chữ 200% thì tiền không bị cắt
  await p.evaluate(() => { localStorage.klCart = JSON.stringify(P.slice(0, 9).map(x => [x.k + '|' + (x.c && tones(x)[1] ? tones(x)[1][1] : ''), 9])); });
  const was = p.viewportSize(); await p.setViewportSize({ width: 1024, height: 700 }); await p.reload(); assert.equal(await view(), 'form');
  assert.ok(await p.evaluate(() => document.querySelector('.sums').getBoundingClientRect().bottom <= document.querySelector('#go').getBoundingClientRect().top), 'nút đè lên tổng đơn');
  await p.setViewportSize({ width: 600, height: 900 }); assert.ok(await p.evaluate(() => document.querySelector('.sum-top').offsetHeight <= 48), 'thanh đơn gãy dòng');
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await p.click('.sum-top');
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.sums dd')].every(e => e.getBoundingClientRect().right <= innerWidth - 15)), 'chữ 200%: tiền bị cắt'); await p.setViewportSize(was);

  // Trang hỗ trợ: chữ viết sẵn trong HTML phải khớp RULE, giờ mở cửa đúng ở hai đầu
  await p.goto(url + 'ho-tro.html');
  assert.deepEqual(await p.evaluate(async () => {
    const t = e => e.textContent.replace(/\s/g, ' '), raw = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html').querySelectorAll('[data-r]');
    return $$('[data-r]').map((e, i) => [e.dataset.r, t(e), t(raw[i])]).filter(([k, now, was]) => k !== 'hen' && now !== was);
  }), []);
  const at = ['2026-12-25T08:59', '2026-12-25T09:00', '2026-12-27T20:29', '2026-12-25T20:30', '2027-01-01T10:00'];
  assert.deepEqual(await p.evaluate(at => at.map(t => openAt(Date.parse(t + ':00+07:00'))), at), [false, true, true, false, null]);
  assert.deepEqual(errs, []); assert.deepEqual(sent, []); console.log('OK');
} finally { await b.close(); }
