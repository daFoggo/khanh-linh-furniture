// Trang hỗ trợ: số liệu lấy từ RULE, đánh dấu mục đang xem, giờ mở cửa
const nam = RULE.nghi.filter(n => n.split('/').length < 3), tet = RULE.nghi.filter(n => n.split('/').length > 2);
const R = { ngay: RULE.ngay.join(' đến '), 'ngay-': RULE.ngay.join('–'), xa: RULE.xa.join(' đến '), free: vnd(RULE.free), phi: vnd(RULE.phi), coc: `${RULE.coc * 100}%`, tra: RULE.tra, go: RULE.bh[0], vai: RULE.bh[1], chot: `${RULE.chot}:00`,
  nghi: nam.join(', '), tet: `${tet[0].replace(/\/\d+$/, '')} đến ${tet.at(-1)}`, hen: `Đặt bây giờ, nhận ${when()}`, gio: GIO };
$$('[data-r]').forEach(e => e.textContent = R[e.dataset.r]);

// Chữ lớn thì đầu trang xuống hai hàng: đo chiều cao thật để mục mở từ liên kết không bị che
new ResizeObserver(() => document.documentElement.style.setProperty('--dau', Math.floor(head.getBoundingClientRect().height) + 'px')).observe(head);
// Menu và giỏ có đường dẫn tới chính trang này: đóng hộp lại để thấy mục đó
document.addEventListener('click', e => { const a = e.target.closest('dialog a[href*="#"]'); if (a?.pathname === location.pathname) shut(a.closest('dialog')); });

// Đang mở hay đóng, theo giờ Việt Nam (UTC+7). Ngày lễ thì không đoán
const [OPEN, CLOSE] = RULE.mo.map(t => { const [h, m] = t.split(':'); return h * 60 + +m; });
const openAt = ms => { const d = new Date(ms + 7 * 36e5), m = d.getUTCHours() * 60 + d.getUTCMinutes(); return d.getUTCDay() && !works(d) ? null : m >= OPEN && m < CLOSE; };
const hours = () => { const on = openAt(Date.now()), h = $('#mo'), t = on === null ? '<span>Hôm nay lễ</span><b>Hỏi shop</b><span>trước khi ghé</span>' : on ? `<span>Đang mở</span><b><small>đến</small> ${RULE.mo[1]}</b><span>mỗi ngày</span>` : `<span>Đang đóng</span><b><small>mở lại</small> ${RULE.mo[0]}</b><span>mỗi ngày</span>`;
  if (h.t !== t) { h.innerHTML = h.t = t; h.classList.toggle('shut', !on);
    $$('.gio').forEach(g => g.innerHTML = on === null ? 'Hôm nay lễ, nhắn shop trước khi ghé' : `<b class="${on ? 'on' : ''}">${on ? 'Đang mở' : 'Đang đóng'}</b>${GIO} mỗi ngày`); } };
hours(); setInterval(hours, 60000);
