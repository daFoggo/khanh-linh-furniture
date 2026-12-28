// Trang đặt hàng. Giỏ, giá, phí, cọc và ngày giao lấy từ app.js. Bản thiết kế: không gửi gì đi đâu
const form = $('#form'), sel = $('#tinh'), DRAFT = 'klDatHang', DON = 'klDon';
const ses = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage[k]); v ? sessionStorage[k] = JSON.stringify(v) : delete sessionStorage[k]; } catch {} };
const put = (id, t) => { const e = $('#' + id); if (e.textContent !== t) e.textContent = t; }; // chỉ ghi khi chữ thật sự đổi
const draw = (e, h) => { if (e.h !== h) e.innerHTML = e.h = h; };
const cap = s => s[0].toUpperCase() + s.slice(1);

// Nơi giao: 'in' nội thành hai thành phố, 'out' nơi khác, '' chưa chọn
const zone = () => !sel.value ? '' : 'in' in sel.selectedOptions[0].dataset ? 'in' : 'out';
// Ngoài nội thành thì phí chưa biết: không cộng phí nội thành vào, phần trả nốt ghi rõ là chưa gồm phí
const bill = (goods, z, full) => { const f = z === 'in' ? fee(goods) : 0, dep = split(goods)[0], now = full ? goods + f : dep; return { f, total: goods + f, now, rest: goods + f - now }; };
// Các ngày làm việc có thể giao. arrive() cho ngày làm việc thứ RULE.ngay[0], từ đó đếm tiếp
const days = z => { const [a, b] = z === 'in' ? RULE.ngay : RULE.xa, out = []; let d = arrive()[0];
  for (let i = RULE.ngay[0]; i <= b; i++) { if (i >= a) out.push(d); do d = new Date(+d + DAY); while (!works(d)); } return out; };
const dayKey = d => String(Math.floor(d / DAY));

// Số điện thoại: bỏ khoảng trắng, dấu chấm, gạch; +84 hoặc 84 đổi thành 0
const phone = v => v.replace(/[\s.()-]/g, '').replace(/^(\+84|0084|84(?=\d{9,10}$))0?/, '0');
const CHECK = {
  ten: v => v.trim().length > 1 ? '' : 'Điền họ tên người nhận',
  sdt: v => { const p = phone(v); return /^0(2\d{9}|[35789]\d{8})$/.test(p) ? '' : !p ? 'Điền số điện thoại người nhận' : /\D/.test(p) ? 'Số điện thoại chỉ gồm chữ số'
    : /^0[35789]/.test(p) ? `Số di động có 10 chữ số, đang có ${p.length}` : 'Số này chưa đúng, ví dụ 0912 345 678'; },
  tinh: v => v ? '' : 'Chọn tỉnh, thành phố nơi giao',
  phuong: v => v.trim() ? '' : 'Điền phường hoặc xã',
  duong: v => v.trim() ? '' : 'Điền số nhà và tên đường',
  ghi: v => v.length > 300 ? `Ghi chú tối đa 300 ký tự, đang có ${v.length}` : '' };
const HINT = Object.fromEntries(Object.keys(CHECK).map(k => [k, $(`#${k}-h`).textContent]));
const hintOf = k => k !== 'tinh' ? HINT[k] : { '': HINT.tinh, in: `Nội thành là các quận trước ngày 1/7/2025. Giao ${RULE.ngay.join(' đến ')} ngày làm việc`, out: `Giao ${RULE.xa.join(' đến ')} ngày làm việc, báo phí trước khi giao` }[zone()];
// Lời báo lỗi thay vào đúng dòng gợi ý dưới ô, nên trang không xô
const check = (el, show = true) => { const m = CHECK[el.id](el.value); if (show) mark(el, m); return m; };
const mark = (el, m) => { m ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); put(el.id + '-h', m || hintOf(el.id)); };

let order = null, last = false; // last: đang xem đơn vừa đặt. Có món mới trong giỏ thì đơn cũ vẫn còn, mở lại được từ đầu form
// Ở màn xác nhận, ảnh món là ảnh, không mở xem nhanh
const still = h => h.replace(/^<button class="([^"]+)"[^>]*>/, '<span class="$1">').replace('</button>', '</span>');
const lines = items => items.map(([key, q]) => { const [k, n] = key.split('|'), p = by[k], t = n && tone(p, n);
  const pic = thumb(p, t).replace('loading="lazy"', 'decoding="sync"');
  return `<li>${items === order?.items ? still(pic) : pic}<div><h3>${p.n}</h3><p class="mat">${t ? `<i class="sw" style="background:${t[0]}"></i>Màu ${n.toLowerCase()}` : p.m}</p><p class="mat">Số lượng ${q}</p></div><b>${vnd(p.p * q)}</b></li>`; }).join('');

const drawSum = (items, n, goods, z, full) => { const b = bill(goods, z, full), out = z === 'out';
  draw($('#lines'), lines(items));
  put('l-goods', `Tiền hàng, ${n} món`); put('v-goods', vnd(goods));
  put('l-fee', out ? 'Giao hàng, chưa gồm lắp' : 'Giao và lắp'); put('v-fee', z === 'in' ? b.f ? vnd(b.f) : 'Miễn phí' : out ? 'Báo trước khi giao' : 'Theo nơi giao');
  put('l-total', z === 'in' ? 'Thành tiền' : 'Tạm tính'); put('v-total', vnd(b.total));
  put('l-now', full ? 'Trả hôm\u00a0nay' : `Cọc hôm\u00a0nay (${RULE.coc * 100}%)`); put('v-now', vnd(b.now));
  put('v-rest', out ? b.rest ? `${vnd(b.rest)} + phí giao` : 'Phí giao' : b.rest ? vnd(b.rest) : z ? 'Đã trả đủ' : 'Phí giao, nếu có');
  put('s-n', `Đơn, ${n} món`); put('s-t', vnd(b.total));
  return b; };

const drawDays = z => { const on = form.ngay?.value, list = z ? days(z) : [];
  z ? $('#days').setAttribute('role', 'radiogroup') : $('#days').removeAttribute('role');
  draw($('#days'), z ? list.map(d => `<label class="day"><input type="radio" name="ngay" value="${dayKey(d)}"><span class="disc"><i></i><b>${d.getUTCDate()}/${d.getUTCMonth() + 1}</b></span><span class="lab">${cap(THU[d.getUTCDay()])}</span></label>`).join('')
    : `<p class="wait-day">Chọn tỉnh, thành phố ở trên để thấy các ngày giao được</p>`);
  if (z) form.ngay.value = list.some(d => dayKey(d) === on) ? on : dayKey(list[0]);
  put('ngay-h', z === 'out' ? 'Shop báo phí và hẹn lại ngày này trước khi giao. Phí chưa gồm lắp. Cần lắp thì hỏi shop qua Zalo.' : z ? 'Giao thứ Hai đến thứ Bảy. Cần muộn hơn thì hỏi shop qua Zalo.' : 'Giao thứ Hai đến thứ Bảy.'); };

let sending = false;
const render = () => {
  const n = count();
  const view = order && (last || !n) ? 'done' : n ? 'form' : 'empty';
  $('#top').dataset.view = view;
  document.title = `${{ done: 'Đã nhận đơn', form: 'Đặt hàng', empty: 'Giỏ đang trống' }[view]} · Khánh Linh`;
  if (view === 'done') try { return drawDone(n); } catch { order = null; ses(DON, null); return render(); } // đơn lưu bị hỏng hoặc có món đã ngừng bán: bỏ, về màn thường
  if (view === 'empty') return;
  $('#last').hidden = !order;
  const z = zone(), goods = sum(), full = form.muc.value === 'du', b = drawSum([...cart], n, goods, z, full), c = bill(goods, z), d = bill(goods, z, true);
  drawDays(z);
  if (!sending) put('go', `${full ? 'Trả đủ' : 'Đặt cọc'} ${vnd(b.now)}`);
  put('pc', `${RULE.coc * 100}%`); put('o-coc', vnd(c.now)); put('o-coc2', `Khi nhận trả nốt ${vnd(c.rest)}${z === 'in' ? '' : z ? ' và phí giao' : ', chưa tính phí giao'}`);
  put('o-du', vnd(d.now)); put('o-du2', z === 'in' ? 'Khi nhận không phải trả thêm' : z ? 'Phí giao trả sau, khi shop báo' : 'Chưa tính phí giao');
  // Mục nào đủ thì hình của nó đổi thành dấu xong
  const ok = ids => ids.every(id => !check($('#' + id), false)), s = [ok(['ten', 'sdt']), ok(['tinh', 'phuong', 'duong']), !!z]; s.push(s.every(Boolean));
  $$('.step').forEach((e, i) => e.classList.toggle('ok', s[i]));
};

const drawDone = more => { const { ma, d, day, z, n, goods, items } = order; if (!ma || !(day > 0) || !(n > 0)) throw 0;
  const full = d.muc === 'du', qr = d.cach === 'qr', b = drawSum(items, n, goods, z, full), at = new Date(day * DAY), end = new Date(+at + RULE.tra * DAY), tien = full ? 'tiền hàng' : 'cọc';
  const step = (c, s, i, when, h, body) => `<li><span class="mark" style="--c:var(--${c});--s:var(--s-${s})" aria-hidden="true">${ico(i)}</span><p class="at">${when}</p><div><h2>${h}</h2>${body}</div></li>`;
  draw($('#done'), `<span class="burst-ok" aria-hidden="true">${ico('check')}</span>
    <h1 id="h-done" tabindex="-1">${qr ? `Đã nhận đơn, giờ bạn chuyển ${tien}` : 'Đã nhận đơn, cảm ơn bạn'}</h1>
    <p class="ma">Mã đơn <b>${ma}</b></p>
    <p class="demo">Bản thiết kế thử: đơn này không được gửi đi và chưa có khoản tiền nào được trả.</p>
    <ol class="next">${step('sky-2', 'cookie4', 'card', 'Hôm nay', qr ? `Chuyển khoản ${vnd(b.now)}` : `Đã trả ${vnd(b.now)} bằng thẻ`, qr
      ? `<div class="qr"><p class="qr-box"><b>Mã QR mẫu</b>Không quét được</p><dl><div><dt>Số tiền</dt><dd>${vnd(b.now)}</dd></div><div><dt>Nội dung</dt><dd>${ma}</dd></div><div><dt>Tài khoản</dt><dd>Sẽ có khi mở bán</dd></div></dl></div>`
      : '<p>Trên trang thật, bạn nhập thẻ ở cổng thanh toán xong mới tới màn hình này. Bản thử chưa trừ tiền.</p>')}
    ${step('blush-2', 'clover', 'chat', 'Trước khi giao', z === 'out' ? 'Shop báo phí giao' : 'Đổi ngày hoặc hủy qua Zalo', `<p>${z === 'out' ? 'Bạn biết phí rồi hàng mới đi. ' : ''}Hủy trước khi hàng rời kho thì hoàn đủ số tiền đã trả.</p>`)}
    ${step('butter-2', 'sunny', 'truck', cap(dm(at)), z === 'out' ? 'Nhận hàng' : 'Nhận hàng và lắp', `<p>${b.rest || z === 'out' ? `Trả nốt ${[b.rest && vnd(b.rest), z === 'out' && 'phí giao'].filter(Boolean).join(' và ')} bằng chuyển khoản, thẻ hoặc tiền mặt.` : 'Đã trả đủ, không phải trả thêm.'}${z === 'out' ? ' Phí giao chưa gồm lắp. Cần lắp thì hỏi shop.' : ''}</p>`)}
    ${step('leaf-2', 'gem', 'shield', `Đến ${dm(end)}`, `Đổi trả trong ${RULE.tra} ngày`, `<p>Nếu hàng lỗi hoặc không đúng mẫu, shop đến lấy và chịu phí chở. <a class="link" href="ho-tro.html#doi-tra">Xem đổi trả</a></p>`)}</ol>
    <dl class="to"><div><dt>Người nhận</dt><dd>${safe(d.ten)}<br>${phone(d.sdt).replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3')}</dd></div><div><dt>Giao đến</dt><dd>${safe(`${d.duong}, ${d.phuong}, ${d.tinh.split(',')[0]}`)}</dd></div>${d.ghi.trim() ? `<div><dt>Ghi chú</dt><dd>${safe(d.ghi)}</dd></div>` : ''}</dl>
    <div class="acts"><a class="btn ink" href="${ZALO}" target="_blank" rel="noopener">${ico('chat')}Hỏi về đơn qua Zalo</a>${more ? `<button class="btn line" type="button" id="new-order">Đặt ${more} món đang có trong giỏ</button>` : '<a class="btn line" href="index.html">Về trang chủ</a>'}</div>`);
};

form.addEventListener('input', e => { const el = e.target;
  if (CHECK[el.id]) { el.typed = 1; if (el.ariaInvalid === 'true' || el === sel) check(el); }
  ses(DRAFT, Object.fromEntries(new FormData(form)));
  render();
  if (el === sel) tell(`${$('#tinh-h').textContent}. ${$('#go').textContent}`);
  if (el.name === 'muc') tell($('#go').textContent); });
// Rời ô: chỉ báo lỗi khi khách đã gõ, không trách người mới đi ngang qua
form.addEventListener('focusout', e => { const el = e.target; if (CHECK[el.id] && el.typed && check(el)) tell(check(el)); });
// Đi bằng phím Tab trên máy nhỏ: ô nằm dưới thanh đáy thì kéo lên giữa màn hình
// Bấm bằng chuột hay ngón tay thì không cuộn: trang trôi đi là lựa chọn hụt
let byKey = false; addEventListener('keydown', () => byKey = true, true); addEventListener('pointerdown', () => byKey = false, true);
form.addEventListener('focusin', e => { if (!byKey) return; const el = e.target.closest('.f, .opt, .day') || e.target, bar = $('.sum'); if (getComputedStyle(bar).bottom === '0px' && el.getBoundingClientRect().bottom > bar.getBoundingClientRect().top) { el.style.scrollMarginBottom = bar.offsetHeight + 12 + 'px'; el.scrollIntoView({ block: 'end' }); } });
form.addEventListener('submit', e => { e.preventDefault();
  if (sending || !cart.size) return;
  put('go-msg', '');
  const day = form.ngay?.value; render();
  const bad = Object.keys(CHECK).map(k => $('#' + k)).filter(el => check(el));
  if (bad.length) { byKey = true; bad[0].focus(); return tell(`Còn ${bad.length} ô cần xem lại`); }
  if (form.ngay.value !== day) { put('ngay-h', 'Đã qua giờ chốt đơn nên ngày giao vừa đổi. Xem lại rồi bấm đặt lần nữa.'); return $('#days input:checked').focus(); }
  const go = $('#go'), sent = { ma: 'KL' + String(Date.now()).slice(-6), d: Object.fromEntries(new FormData(form)), day: +day, z: zone(), n: count(), goods: sum(), items: [...cart] };
  sending = true; busy(go, true); tell('Đang gửi đơn');
  // shortcut: giả lập gửi đơn và mã đơn, thay bằng lệnh gọi máy chủ (mã do máy chủ cấp, chống gửi trùng) khi mở bán
  setTimeout(() => { sending = false; busy(go, false);
    if (!navigator.onLine) { render(); return put('go-msg', 'Chưa gửi được đơn. Kiểm tra mạng rồi bấm lại, hoặc gọi 0900\u00a0000\u00a0000.'); }
    order = sent; last = true;
    sent.items.forEach(([k, q]) => { const left = (cart.get(k) || 0) - q; left > 0 ? cart.set(k, left) : cart.delete(k); }); // món thêm từ thẻ khác trong lúc gửi vẫn còn
    ses(DON, order); ses(DRAFT, null); form.reset(); put('tinh-h', hintOf('tinh')); drawCart(); render(); toTop('#h-done'); }, 600); });
const toTop = id => { scrollTo({ top: 0, behavior: 'instant' }); focus($(id)); };
const show = on => { last = on; render(); toTop(on ? '#h-done' : '#h-form'); };
$('#see-last').onclick = () => show(true);
$('#done').addEventListener('click', e => e.target.closest('#new-order') && show(false));

$('.sum-top').onclick = e => { const b = e.currentTarget, on = b.ariaExpanded !== 'true'; b.ariaExpanded = on; $('.sum').classList.toggle('open', on); };
// Nút Đặt hàng trong giỏ dẫn tới chính trang này: chỉ cần đóng giỏ
addEventListener('click', e => { if (e.target.closest('#order')) { e.preventDefault(); if (last) show(false); shut($('#cart')); } }, true);
// Bỏ món cuối trong giỏ rồi đóng: nút Sửa giỏ đã ẩn, đưa focus về nội dung trang
$('#cart').addEventListener('close', () => { if ($('#top').dataset.view === 'empty') focus($('#top')); });
new MutationObserver(render).observe($('#cart-foot'), { childList: true }); // app.js vẽ lại giỏ thì tính lại đơn

$('#ghe').innerHTML = `<span class="ghe" ${vars(CATS[0])}>${fig(CATS[0], '200px')}</span>`; // giỏ trống: chiếc ghế còn trống

// Tải lại trang: trả lại chữ đã điền, hoặc đơn vừa đặt
order = ses(DON) || null;
Object.entries(ses(DRAFT) || {}).forEach(([k, v]) => { if (k !== 'ngay' && form[k]) form[k].value = v; });
render();
{ const d = ses(DRAFT)?.ngay; if (d && $(`#days [value="${d}"]`)) form.ngay.value = d; if (zone()) put('tinh-h', hintOf('tinh')); }
