// Riêng trang chủ. Dữ liệu, chính sách, giỏ, tìm kiếm, xem nhanh và hộp thoại nằm ở app.js; đường dẫn danh mục, hàng hình loại và cách xếp ô nằm ở danh-muc.js (DM)
// Đầu trang: chỉ món lớn có nút thêm nền xanh
$$('[data-hero]').forEach(el => { const p = by[el.dataset.hero];
  el.insertAdjacentHTML('beforeend', `${p.scene ? '' : `<div class="stage">${cut(p, `--s:${p.s}`, alt(p), 'c')}</div>`}${see(p)}${off(p)}<div class="tag"><div><h2><a href="${url(p.k)}">${p.n}</a></h2>${price(p)}</div>${addBtn(p, 0, 0, p.scene)}</div>`); });

// Tám loại là tám liên kết sang trang danh mục; tám món bán chạy xếp ô rộng xen ô hẹp như lưới danh mục
$('.tabs').innerHTML = CATS.map(c => DM.tab(c, '(max-width: 767px) 72px, 9vw')).join('');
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

// Theo phòng: bốn ảnh nối nhau trong một khung. Kéo, vuốt hay bấm tên phòng thì dải trượt tới, ảnh trôi ngược trong khung (drift trong style.css). Ba món và tổng tiền đổi theo ảnh đang thấy
{
const rt = $('.room-tabs'), box = $('#room-photo'), track = $('.room-track', box);
let cur = -1, turn = 0;
rt.innerHTML = ROOMS.map(([n], i) => `<button data-room="${i}">${n}</button>`).join('');
track.insertAdjacentHTML('beforeend', ROOMS.slice(1).map(([, , alt, at]) => `<div class="room-cell"><img alt="${alt}" width="1000" height="1000" draggable="false" style="object-position:${at}"></div>`).join(''));
const cells = [...track.children], pics = cells.map(c => $('img', c)); pics[0].draggable = false;
const load = () => pics.forEach((m, i) => { if (m.getAttribute('src')) return; const s = ROOMS[i][1]; // ba ảnh sau chỉ tải khi khách cuộn tới khối này
  m.sizes = '(max-width: 767px) 100vw, 55vw'; m.srcset = `${IMG}${s}-m.webp 1000w, ${IMG}${s}-1600.webp 1600w, ${IMG}${s}.webp 2400w`; m.src = `${IMG}${s}-m.webp`; });
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { load(); o.disconnect(); } }).observe(box);
const room = i => { if (i === cur) return; const [n, , , , ks] = ROOMS[i], first = cur < 0; cur = i;
  $('#room-list').innerHTML = ks.map(k => row(by[k], addBtn(by[k]))).join('');
  $('#room-all').innerHTML = `<span>Thêm cả ${ks.length} món<i>${vnd(ks.reduce((a, k) => a + by[k].p, 0))}</i></span><span aria-hidden="true">${ico('check')}Đã thêm</span>`; $('#room-all').dataset.all = ks;
  $('#room-go').href = roomUrl(i); $('#room-go').textContent = `Xem riêng ${n.toLowerCase()}`;
  $$('button', rt).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); cells.forEach((c, j) => c.ariaHidden = i !== j);
  if (!first) tell(`${n}: ${ks.length} món`); };
room(0);

// Dải đuổi theo đích, nhanh rồi chậm dần; đổi đích giữa chừng vẫn liền mạch. going: đang trượt tới phòng vừa bấm, chưa đổi món theo ảnh lướt qua
let to = 0, x = 0, raf = 0, last = 0, going = false, held = null, moved = 0;
const stop = () => { cancelAnimationFrame(raf); raf = 0; going = false; turn++; box.classList.remove('loading'); };
const rest = () => { raf = 0; going = false; if (held === null) track.classList.remove('glide'); };
const step = t => { x += (to - x) * (1 - Math.exp(-Math.min(t - last, 50) / 200)); last = t; const end = Math.abs(to - x) < .5; track.scrollLeft = end ? to : x; end ? rest() : raf = requestAnimationFrame(step); };
const glide = v => { to = Math.max(0, Math.min(track.scrollWidth - track.clientWidth, v)); track.classList.add('glide');
  if (RM.matches) { track.scrollLeft = to; rest(); } else if (!raf) { x = track.scrollLeft; last = performance.now(); raf = requestAnimationFrame(step); } };
rt.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.room, from = Math.round(track.scrollLeft / track.clientWidth), id = ++turn; going = true; room(i); load(); box.classList.add('loading'); // ảnh cũ đứng yên tới khi các ảnh sắp lướt qua đã tải
  Promise.all(pics.slice(Math.min(from, i), Math.max(from, i) + 1).map(m => m.decode().catch(() => {}))).then(() => { if (id !== turn) return; box.classList.remove('loading');
    if (!pics[i].naturalWidth) tell(`Chưa tải được ảnh ${ROOMS[i][0].toLowerCase()}`); glide(i * track.clientWidth); }); });
track.addEventListener('scroll', () => { if (!going) room(Math.max(0, Math.min(ROOMS.length - 1, Math.round(track.scrollLeft / track.clientWidth)))); }, { passive: true });
track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; stop(); held = e.clientX; moved = 0; to = track.scrollLeft; track.classList.add('held'); }); // cảm ứng: trình duyệt tự cuộn
const drop = () => { if (held === null) return; held = null; track.classList.remove('held'); const w = track.clientWidth, at = (to - moved) / w; // kéo quá một phần năm khung là sang phòng kế
  if (moved || track.classList.contains('glide')) glide(Math.round(Math.abs(moved) > w / 5 ? Math.round(at) + Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved) / w)) : at) * w); };
addEventListener('pointermove', e => { if (held === null) return; if (!e.buttons) return drop(); const d = held - e.clientX; held = e.clientX; const old = to; glide(to + d); moved += to - old; });
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
for (const n of ['wheel', 'touchstart']) track.addEventListener(n, () => { stop(); track.classList.remove('glide'); }, { passive: true });
new ResizeObserver(() => { if (!raf && held === null) track.scrollLeft = cur * track.clientWidth; }).observe(track);
}

$('main').insertAdjacentHTML('beforeend', facts());
