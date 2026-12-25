// Riêng trang chủ. Dữ liệu, chính sách, giỏ, tìm kiếm, xem nhanh và hộp thoại nằm ở app.js; đường dẫn danh mục, hàng hình loại và cách xếp ô nằm ở danh-muc.js (DM)
// Đầu trang: chỉ món lớn có nút thêm nền xanh
$$('[data-hero]').forEach(el => { const p = by[el.dataset.hero];
  el.insertAdjacentHTML('beforeend', `${p.scene ? '' : `<div class="stage">${cut(p, `--s:${p.s}`, alt(p), 'c')}</div>`}${see(p)}${off(p)}<div class="tag"><div><h2><a href="${url(p.k)}">${p.n}</a></h2>${price(p)}</div>${addBtn(p, 0, 0, p.scene)}</div>`); });

// Tám loại là tám liên kết sang trang danh mục; tám món bán chạy xếp ô rộng xen ô hẹp như lưới danh mục
$('.tabs').innerHTML = CATS.map(c => DM.tab(c, '(max-width: 799px) 72px, 9vw')).join('');
// Bốn ô rộng và bốn ô hẹp đầu danh sách bán chạy: lưới kín hàng và giữ nhịp rộng hẹp. Máy hẹp: ô rộng chiếm cả hàng nên chỉ ô đầu và ô cuối để rộng
const B = BEST.map(k => by[k]), W = B.filter(p => p.w).slice(0, 4), N = B.filter(p => !p.w).slice(0, 8 - W.length), thin = p => ({ ...p, w: 0 });
const best = () => $('#grid').innerHTML = (NARROW.matches && W.length > 1 ? [W[0], ...N.slice(0, 2), ...W.slice(1, -1).map(thin), ...N.slice(2), W.at(-1)] : DM.pack([...W, ...N])).map(p => card(p)).join('');
best(); NARROW.addEventListener('change', best);
$('#more').textContent = `Xem tất cả ${P.length} sản phẩm`;
const saved = () => { const s = $('#saved'); s.hidden = !liked.size; s.innerHTML = `${ico('heart')}Đã lưu <b>${liked.size}</b>`; };
saved(); addEventListener('liked', saved);
// Khối giảm giá: số món, mức giảm và hạn lấy từ dữ liệu
const cheap = P.filter(p => p.o), so = ['', 'Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười'];
$('#h-sale').textContent = `${so[cheap.length] || cheap.length} món giảm giá cuối năm`; $('.burst').lastChild.data = `−${Math.max(...cheap.map(pct))}%`; $('#han').textContent = HAN && HAN + '. ';
$('#sale-grid').innerHTML = ['sofa-da-bo', 'ghe-da-xoay', 'tu-vay'].map(k => card({ ...by[k], w: 0, slim: 1 })).join('');

// Theo phòng: hai ảnh chồng nhau; ba món và tổng tiền đổi ngay khi bấm, ảnh đổi khi đã giải mã xong. Ảnh hỏng thì giữ ảnh cũ
const rt = $('.room-tabs'), box = $('#room-photo'), imgs = [$('img', box), new Image()]; // ảnh thứ hai chỉ tạo khi đổi phòng
let front = 0, turn = -1;
rt.innerHTML = ROOMS.map(([n], i) => `<button data-room="${i}">${n}</button>`).join('');
const room = i => { const [n, s, alt, at, ks] = ROOMS[i], next = imgs[turn < 0 ? 0 : 1 - front], id = ++turn;
  $('#room-list').innerHTML = ks.map(k => row(by[k], addBtn(by[k]))).join('');
  $('#room-all').innerHTML = `<span>Thêm cả ${ks.length} món<i>${vnd(ks.reduce((a, k) => a + by[k].p, 0))}</i></span><span aria-hidden="true">${ico('check')}Đã thêm</span>`; $('#room-all').dataset.all = ks;
  $('#room-go').href = roomUrl(i); $('#room-go').textContent = `Xem riêng ${n.toLowerCase()}`;
  $$('button', rt).forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  if (!id) return; // lần đầu: ảnh, alt và vị trí đã có sẵn trong HTML
  tell(`${n}: ${ks.length} món`);
  next.srcset = `${IMG}${s}-m.webp 1000w, ${IMG}${s}-1600.webp 1600w, ${IMG}${s}.webp 2400w`; next.sizes = '(max-width: 799px) 100vw, 55vw'; next.src = `${IMG}${s}-m.webp`; next.alt = ''; next.style.objectPosition = at;
  next.loading = 'eager'; box.prepend(next); box.classList.add('loading');
  next.decode().catch(() => {}).then(() => { if (id !== turn) return;
    box.classList.remove('loading'); box.classList.toggle('no-img', !next.naturalWidth); if (!next.naturalWidth) return tell(`Chưa tải được ảnh ${n.toLowerCase()}. Kiểm tra mạng rồi chọn lại phòng này`);
    next.alt = alt; imgs[front].classList.remove('on'); imgs[front].alt = ''; next.classList.add('on'); front = 1 - front; }); };
room(0);

$('main').insertAdjacentHTML('beforeend', facts());
rt.addEventListener('click', e => { const b = e.target.closest('button'); if (b) room(+b.dataset.room); });
