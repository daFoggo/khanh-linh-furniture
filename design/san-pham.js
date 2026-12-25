// Trang sản phẩm: san-pham.html?mon=<mã món>&mau=<tên màu>. Dữ liệu, màu, giỏ, chính sách và hộp thoại lấy ở app.js
const Q = new URLSearchParams(location.search), root = $('#sp');
// Ảnh nhỏ hỏng: để ô trống, không hiện hình vỡ của trình duyệt (ảnh lớn đã có app.js lo)
root.addEventListener('error', e => e.target.closest('.th, .sp-tones button')?.classList.add('no-img'), true);
const STG = '(max-width: 899px) 80vw, 576px';
// Ảnh nền trắng trên sân khấu hiện không quá nửa cỡ ảnh gốc (gốc 1000px, góc chụp và màu khác 1200px cạnh dài), để còn nét trên màn hình nét cao
const capOf = a => Math.round(576 * Math.min(1, a.w / a.h));
const onStage = (p, t) => t[3] ? tight(t[3], `--cap:${capOf(t[3])}px`, `${p.n}, màu ${t[1].toLowerCase()}`, STG)
  : cut(p, `--cap:${Math.round((p.a ? 460 : 576) * p.b[2] / 1000)}px`, alt(p), p.a ? 'c' : '', STG);
const first = h => h.replace('loading="lazy"', 'fetchpriority="high"'); // ảnh chính tải trước, các ảnh khác tải sau
// Lưới bốn cột luôn kín hàng: một ô rộng và hai ô hẹp như trang chủ, ít món thì nới ô hẹp thành ô rộng
const few = list => { const w = list.find(x => x.w), out = (w ? [w, ...list.filter(x => x !== w).slice(0, 2)] : list.slice(0, 4)).map(x => ({ ...x, w: x === w ? 1 : 0 }));
  let c = out.reduce((s, x) => s + 1 + x.w, 0); for (const x of out) if (c < 4 && !x.w) { x.w = 1; c++; } return out; };

const page = p => {
  const ts = tones(p), base = ts[0][1].toLowerCase(), gs = p.scene ? [] : more(p).filter(a => a.t === 'g'), story = more(p).filter(a => a.t !== 'g');
  const cat = CATS.find(c => c[0] === p.c), back = catUrl(cat ? p.c : 'tat-ca'), [dep, rest] = split(p.p), f = fee(p.p);
  const names = ['Ảnh chính', ...gs.map(a => a.n)];
  let t = tone(p, Q.get('mau'));
  const sync = () => { try { history.replaceState(null, '', url(p.k, t[1])); } catch {} }; // tệp mở thẳng từ ổ đĩa thì trình duyệt không cho đổi địa chỉ
  if (Q.has('mau') && Q.get('mau') !== t[1]) sync(); // màu không có: sửa địa chỉ để không bị chia sẻ tiếp
  const slides = p.scene ? [first(scene(p, 'room', '(max-width: 899px) 100vw, 60vw'))] : [first(onStage(p, t)), ...gs.map(a => tight(a, `--cap:${capOf(a)}px`, `${p.n}: ${a.n.toLowerCase()}`, STG))];

  // Ảnh chụp bên dưới: một ảnh phòng lớn, các ảnh cận và mẫu chất liệu nhỏ hơn, khối thông tin lấp chỗ còn lại
  const big = story.find(a => a.t === 'p'), small = story.filter(a => a !== big), T = small.length;
  const wide = (big ? T === 1 || T === 3 : T === 3) && (small.find(a => a.w / a.h > 1.2) || small.find(a => a.t === 'v') || small[0]); // lẻ ô: một ảnh nằm ngang hai cột
  const mates = p.scene ? P.filter(x => x.scene === p.scene && x !== p) : [];
  const fc = p.scene ? (mates.length ? 'f-2' : 'f-row') : big ? (T === 0 ? 'f-22' : T < 3 ? 'f-2' : 'f-row') : T === 1 ? 'f-3' : T === 2 ? 'f-2' : 'f-row';
  const ph = (a, cls) => a.t === 'v' ? `<figure class="sp-ph sp-sw${cls}"><span class="shape">${photo(a, '(max-width: 899px) 44vw, 22vw', `Mẫu chất liệu: ${a.n.toLowerCase()}`)}</span><figcaption>${a.n}</figcaption></figure>`
    : `<figure class="sp-ph${cls}">${photo(a, cls ? '(max-width: 899px) 100vw, 48vw' : '(max-width: 899px) 50vw, 24vw', `${p.n}: ${a.n.toLowerCase()}`)}<figcaption>${a.n}${a === big ? '. Món khác trong ảnh bán riêng' : ''}</figcaption></figure>`;
  const info = `<div class="sp-info ${fc}"><h2>Thông tin</h2><dl>
    <div><dt>Kích thước</dt><dd>${dim(p)}${bed(p) ? `. ${bed(p)}` : ''}</dd></div>
    <div><dt>Chất liệu</dt><dd>${p.m}</dd></div>
    <div><dt>Màu</dt><dd>${ts.length > 1 ? `${ts.length} màu: ` : 'Một màu: '}${ts.map(x => x[1].toLowerCase()).join(', ')}</dd></div>
    <div><dt>Bảo hành</dt><dd>${care(p).replace('Bảo hành ', '')}</dd></div>
    <div><dt>Lắp đặt</dt><dd>${p.c === 'den' ? 'Đèn bàn cắm điện là dùng. Đèn treo trần có thợ lắp ở nội thành Hà Nội, TP.HCM; nơi khác thì hỏi shop' : 'Đã gồm trong phí giao ở nội thành Hà Nội, TP.HCM. Nơi khác chưa gồm, cần lắp thì hỏi shop'}</dd></div>
    <div><dt>Xem tận mắt</dt><dd>Nhắn Zalo hỏi mẫu này đang bày ở đâu trước khi tới. <a class="link" href="${HELP}#showroom">Xem địa chỉ showroom</a></dd></div></dl></div>`;
  const same = P.filter(x => x.c === p.c && x !== p), also = same.length ? few(same) : BEST.slice(0, 4).map(k => ({ ...by[k], w: 0 }));
  const tiles = small.map(a => ph(a, a === wide ? ' wide' : '')).join('');

  const now = h => h.replace('loading="lazy"', 'decoding="sync"'); // ảnh nhỏ nằm ngay màn hình đầu: tải luôn, không hiện ô trống trước
  document.title = `${p.n}, ${vnd(p.p).replace('\u00a0', ' ')} · Khánh Linh`;
  root.innerHTML = `<a class="back" href="${back}"><svg aria-hidden="true"><use href="#i-left"/></svg><span>${cat ? cat[1] : 'Tất cả sản phẩm'}</span></a>
  <div class="sp-top" style="--bg:var(--${cat ? cat[5] : 'sky'})">
    <div class="sp-stage${p.scene ? ' photo' : ''}${slides.length > 1 ? '' : ' solo'}">
      <div class="sp-pics" id="sp-pics" tabindex="-1">${slides.map(h => `<div class="sp-pic${p.hang ? ' hang' : ''}">${h}</div>`).join('')}</div>
      ${off(p)}<button class="like" data-like="${p.k}"${pick(t)} aria-pressed="${isLiked(p.k, t[1])}" aria-label="Lưu ${p.n}">${ico('heart')}</button>
      ${p.scene ? `<figure class="sp-which">${crop(p, '88px')}<figcaption>Món đang xem</figcaption></figure>` : ''}
      ${slides.length > 1 ? `<div class="sp-views" role="group" aria-label="Góc chụp của ${p.n}">${names.map((n, i) => `<button data-view="${i}" aria-pressed="${!i}"><i class="th">${now(mini(i ? slides[i] : onStage(p, t)))}</i><span>${n}</span></button>`).join('')}</div>` : ''}
      <p class="sp-cap" id="sp-cap" hidden></p>
    </div>
    <div class="sp-tray" id="sp-tray">
      <h1 id="sp-name">${p.n}</h1><p class="mat">${p.m}</p>
      ${price(p)}
      ${p.o ? `<p class="sp-note">Giảm ${pct(p)}%, bớt ${vnd(p.o - p.p)}.${HAN && ` ${HAN}.`}</p>` : ''}${bed(p) ? `<p class="sp-note">${bed(p)}.</p>` : ''}${p.scene ? '<p class="sp-note">Giá cho riêng món này. Các món khác trong ảnh bán riêng.</p>' : ''}
      ${ts.length > 1 ? `<div class="sp-tones"><p>Màu: <b id="sp-tone">${t[1]}</b></p><div role="group" aria-label="Chọn màu">${ts.map(x => `<button data-tone="${x[1]}" aria-pressed="${x[1] === t[1]}" aria-label="Màu ${x[1].toLowerCase()}">${now(mini(onStage(p, x)))}<i class="ok">${ico('check')}</i></button>`).join('')}</div><p class="sp-note" id="sp-tone-note" role="status">${toneNote(p, t)}</p></div>` : ''}
      <ul class="qv-facts">
        ${ts.length > 1 ? '' : `<li><i class="sw" style="background:${p.d}"></i>Một màu: ${base}</li>`}
        <li>${ico('ruler')}${dim(p)}</li>
        <li>${ico('truck')}<span><b>Có sẵn.</b> Đặt hôm nay, nhận từ ${when()} ở nội thành Hà Nội, TP.HCM. ${feeLine(p)}.</span></li>
        <li>${ico('shield')}${BACK}.</li>
      </ul>
      <div class="sp-buy">${buyBtn(p, t)}
        <p class="dep">Cọc ${RULE.coc * 100}% khi đặt: <b>${vnd(dep)}</b>. Trả nốt <b>${vnd(rest)}</b> khi nhận${f ? `, đã gồm ${vnd(f)} giao và lắp` : ''}.</p>
        <a class="btn line" href="${ZALO}" target="_blank" rel="noopener" data-ask="${p.k}"${pick(t)} data-msg="#sp-msg">${ico('chat')}Hỏi món này qua Zalo</a><p role="status" id="sp-msg"></p></div>
    </div>
  </div>
  <div class="sp-story${big ? ' has-big' : ''}">${big ? ph(big, ' big') : ''}${big && fc !== 'f-row' ? info + tiles : tiles + info}
    ${mates.length ? `<div class="sp-info f-2"><h2>Cũng có trong ảnh này</h2><ul class="rows">${mates.map(x => row(x, addBtn(x))).join('')}</ul></div>` : ''}</div>`;
  root.insertAdjacentHTML('afterend', `<section class="sp-more" aria-labelledby="h-more"><div class="sp-h"><h2 id="h-more">${same.length ? `${cat[1]} khác` : 'Đang bán chạy'}</h2><a class="btn line" href="${same.length ? back : catUrl('tat-ca')}">${same.length ? `Xem cả ${same.length + 1} ${cat[8]}` : 'Xem tất cả sản phẩm'}</a></div>
    <div class="grid">${also.map(x => card(x)).join('')}</div></section>${facts()}`);
  // Thanh mua: máy tính chỉ hiện khi nút mua chính đã trôi lên khỏi màn hình; điện thoại hiện bất cứ lúc nào không thấy nút mua chính, nên luôn mua được
  document.body.insertAdjacentHTML('beforeend', `<div class="sp-bar${ts.length > 1 ? '' : ' one'}" id="sp-bar" role="region" aria-label="Mua nhanh" inert><i class="th">${mini(p.scene ? crop(p, '48px') : onStage(p, t))}</i><p><b>${p.n}</b><span id="bar-tone">${ts.length > 1 ? `Màu ${t[1].toLowerCase()}` : p.m}</span><em>${vnd(p.p)}</em></p>${price(p)}${buyBtn(p, t).replace(' big', '')}</div>`);

  const pics = $('#sp-pics'), bar = $('#sp-bar'), cap = $('#sp-cap');
  let at = 0, slow;
  // Ảnh góc chụp là màu gốc: đang chọn màu khác thì ghi rõ trên ảnh
  const label = () => { const on = at > 0 && t[3]; cap.hidden = !on; cap.textContent = on ? `${names[at]}: ảnh chụp màu ${base}` : ''; };
  // Đổi góc chụp: ảnh giải mã xong mới chuyển, không có khung trống. Vuốt ngang trên điện thoại vẫn dùng được
  const go = i => { const s = pics.children[i], im = $('img', s); im.loading = 'eager'; im.decode().catch(() => {}).then(() => pics.scrollTo({ left: s.offsetLeft, behavior: 'instant' })); };
  pics.addEventListener('scroll', () => { const i = Math.round(pics.scrollLeft / pics.clientWidth); if (i === at) return; at = i;
    $$('[data-view]', root).forEach((b, j) => b.setAttribute('aria-pressed', i === j)); label(); }, { passive: true });
  addEventListener('load', () => $$('.sp-pic img').forEach(i => i.loading = 'eager')); // sau khi trang tải xong mới tải sẵn các góc chụp, để vuốt tới là có ảnh
  // Đổi màu: ảnh màu mới giải mã xong mới thay ảnh chính, rồi mới quay về ảnh chính. Nút mua, nút hỏi, nút lưu, thanh mua và địa chỉ trang mang theo màu
  const choose = n => { t = tone(p, n); const h = onStage(p, t), say = $('#sp-tone-note'), mau = t[1].toLowerCase();
    clearTimeout(slow); slow = setTimeout(() => say.textContent = `Đang tải ảnh màu ${mau}…`, 300);
    setTone(root, t); setTone(bar, t); $('#sp-tone').textContent = t[1]; say.textContent = toneNote(p, t); $('#bar-tone').textContent = `Màu ${t[1].toLowerCase()}`;
    swap(pics.children[0], h).then(good => { if (good === null) return; // khách đã chọn màu khác
      clearTimeout(slow); say.textContent = good ? toneNote(p, t) : `Chưa tải được ảnh màu ${mau}. Kiểm tra mạng rồi chọn lại màu này.`;
      pics.scrollTo({ left: 0, behavior: 'instant' }); label(); });
    swap($('.th', bar), mini(h)); if ($('[data-view] .th', root)) swap($('[data-view] .th', root), mini(h));
    sync(); };
  document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.view) go(+d.view);
    if (d.tone && e.target.closest('#sp-tray')) choose(d.tone); });
  new ResizeObserver(() => document.documentElement.style.setProperty('--sp-h', bar.offsetHeight + 'px')).observe(bar); // lề cuộn tính theo chiều cao thật của thanh, chữ phóng to vẫn đúng
  new IntersectionObserver(([e]) => { const on = !e.isIntersecting && (e.boundingClientRect.top < 100 || getComputedStyle(bar).bottom === '0px'); if (!on && bar.contains(document.activeElement)) $('.sp-buy .buy').focus({ preventScroll: true }); bar.classList.toggle('on', on); bar.inert = !on; }, { rootMargin: '-80px 0px 0px' }).observe($('.sp-buy .buy'));
};

// Mã món sai hoặc thiếu: nói rõ và chỉ đường về danh sách, không để trang trắng
const none = () => { document.title = 'Không tìm thấy món · Khánh Linh';
  root.innerHTML = `<div class="empty sp-none"><span class="blob">${ico('search')}</span><h1 id="sp-name">Không tìm thấy món này</h1><p>Đường dẫn có thể đã cũ hoặc gõ thiếu. Bạn xem tất cả sản phẩm hoặc tìm theo tên nhé.</p>
    <div class="acts"><a class="btn ink" href="${catUrl('tat-ca')}">Xem tất cả ${P.length} sản phẩm</a><button class="btn line" data-open="search">${ico('search')}Tìm theo tên</button></div></div>`;
  root.insertAdjacentHTML('afterend', `<section class="sp-more" aria-labelledby="h-more"><div class="sp-h"><h2 id="h-more">Đang bán chạy</h2></div><div class="grid">${BEST.slice(0, 4).map(k => card({ ...by[k], w: 0 })).join('')}</div></section>`); };

by[Q.get('mon')] ? page(by[Q.get('mon')]) : none();
