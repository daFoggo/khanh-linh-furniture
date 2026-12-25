// Trang danh mục: một mẫu cho mọi loại, tất cả, đang giảm, đã lưu và kết quả tìm kiếm.
// Trang chủ cũng tải tệp này để dùng chung đường dẫn danh mục, hàng hình loại và cách xếp ô rộng, ô hẹp (DM).
// Cả tệp nằm trong một khối: tên ở đây không đụng tên app.js thêm về sau
{
const ALLC = ['all', 'Tất cả'];
// Một hình loại là một liên kết thật. "Tất cả" không có món đại diện: hình mang số món
const tab = (c, sizes) => `<a href="${to(c[0])}" data-loai="${c[0]}" ${c[2] ? vars(c) : 'class="all"'}>${c[2] ? fig(c, sizes) : `<span class="fig"><i class="shape"></i><b aria-hidden="true">${P.length}</b></span>`}<span class="lab">${c[1]}</span></a>`;

const ord = p => (CATS.findIndex(c => c[0] === p.c) + 99) % 99; // theo thứ tự loại, món không thuộc loại nào đứng cuối
const ALL = [...P].sort((a, b) => ord(a) - ord(b));
const listOf = c => c === 'best' ? BEST.map(k => by[k]) : c === 'all' ? ALL : c === 'sale' ? ALL.filter(p => p.o) : c === 'saved' ? ALL.filter(p => liked.has(p.k)) : ALL.filter(p => p.c === c);
// Xếp hàng: mỗi hàng một ô rộng và hai ô hẹp, ô rộng đổi bên theo hàng; thừa ô rộng thì hai ô rộng một hàng
const pack = list => { const W = list.filter(p => p.w), N = list.filter(p => !p.w), out = [];
  if (!N.length && W.length > 5) for (let x = W.length >> 1; x--;) N.unshift({ ...W.splice(W.findLastIndex(p => !p.scene), 1)[0], w: 0 }); // toàn ô rộng (sofa): nửa thành ô hẹp cho có nhịp, ảnh phòng giữ ô rộng để không cắt mất món
  for (let x = (2 * W.length + N.length) % 4; x-- && W.length;) N.push({ ...W.pop(), w: 0 }); // lẻ cột: ô rộng cuối thành ô hẹp để hàng cuối kín
  const a = Math.min(W.length, N.length >> 1), seq = [['A', a], ['C', (W.length - a) >> 1], ['B', (N.length - 2 * a) >> 2]].flatMap(([t, n]) => Array.from({ length: n }, (_, i) => [(i + .5) / n, t])).sort((x, y) => x[0] - y[0]);
  let flip = 0;
  for (const [, t] of seq) { if (t === 'A') { const w = W.shift(), n = N.splice(0, 2); out.push(...(flip++ % 2 ? [...n, w] : [w, ...n])); } else out.push(...(t === 'C' ? W.splice(0, 2) : N.splice(0, 4))); }
  return [...out, ...W, ...N]; };
const cols = c => pack(listOf(c)).reduce((a, p) => a + (p.w ? 2 : 1), 0);
console.assert(pack(BEST.map(k => by[k])).map(p => p.w ? 2 : 1).join('') === '211112211112' && ['sofa', 'ghe', 'ban', 'giuong', 'tu', 'den', 'sale', 'all'].every(c => cols(c) % 4 === 0), 'pack: hàng không kín');
window.DM = { to, tab, pack };

const view = $('#view');
if (view) {
  const tabs = $('#loai'), sheet = $('#loc');
  tabs.innerHTML = [ALLC, ...CATS].map(c => tab(c, '(max-width: 799px) 56px, 72px')).join('');
  $('#phong').innerHTML = ROOMS.map(([n, s, alt, at, ks], i) => `<a href="${roomUrl(i)}"><img ${sset(s, '(max-width: 799px) 46vw, 23vw')} alt="${alt}" width="1000" height="1000" loading="lazy" style="object-position:${at}"><span><b>${n}</b>${ks.length} món</span></a>`).join('');

  // Màn hình đang xem đọc từ đường dẫn: tim thắng loai. Giá: "a-b" tính bằng triệu, bỏ trống một đầu là không chặn đầu đó, hai đầu ngược nhau thì bỏ.
  const read = search => { const q = new URLSearchParams(search), l = q.get('loai'), c = KEY[l] || l, g = /^(\d*\.?\d*)-(\d*\.?\d*)$/.exec(q.get('gia') || ''), lo = g && +g[1] || 0, hi = g && +g[2] || Infinity;
    const tim = (q.get('tim') || '').trim().slice(0, 80);
    return { q: tim, c: c === 'all' || c === 'saved' || CATS.some(x => x[0] === c) ? c : 'all',
      hue: HUE[q.get('mau')] ? q.get('mau') : '', gia: lo < hi && (lo || hi < Infinity) ? [lo, hi] : null, xep: ['gia-tang', 'gia-giam'].includes(q.get('xep')) ? q.get('xep') : '' }; };
  const gv = g => `${g[0] || ''}-${isFinite(g[1]) ? g[1] : ''}`;
  const link = s => { const q = new URLSearchParams(s.q ? { tim: s.q } : { loai: SLUG[s.c] || s.c });
    if (s.hue) q.set('mau', s.hue); if (s.gia) q.set('gia', gv(s.gia)); if (s.xep) q.set('xep', s.xep); return 'danh-muc.html?' + q; };
  const base = s => s.q ? find(s.q) : listOf(s.c);

  // Khoảng giá theo chính các món đang xem: thử mọi cách cắt ở mốc tròn (triệu đồng), lấy cách chia đều nhất mà khoảng nào cũng có món
  const NICE = [1, 1.5, 2, 3, 5, 7, 10, 15, 20, 25, 30], inR = (p, g) => !g || p.p >= g[0] * 1e6 && p.p < g[1] * 1e6;
  const combos = (a, k) => k ? a.flatMap((x, i) => combos(a.slice(i + 1), k - 1).map(r => [x, ...r])) : [[]];
  const ranges = list => { for (let k = list.length >= 20 ? 3 : list.length >= 6 ? 2 : 1; k; k--) {
    const best = combos(NICE, k).map(c => { const e = [0, ...c, Infinity], g = e.slice(1).map((b, i) => [e[i], b]), n = g.map(r => list.filter(p => inR(p, r)).length); return [Math.max(...n), -Math.min(...n), g]; })
      .filter(x => x[1]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
    if (best) return best[2]; } return []; };
  const tr = x => String(x).replace('.', ','), gl = ([a, b]) => !a ? `Dưới ${tr(b)} triệu` : isFinite(b) ? `${tr(a)} đến ${tr(b)} triệu` : `Từ ${tr(a)} triệu`;
  console.assert(ranges(listOf('sofa')).map(gl).join() === 'Dưới 15 triệu,15 đến 20 triệu,Từ 20 triệu' && ranges(listOf('den')).length === 3 && ranges(listOf('giuong')).length === 2 && !ranges([by.soi]).length, 'ranges: khoảng giá lệch');

  const SORT = [['', 'Nổi bật'], ['gia-tang', 'Giá thấp trước'], ['gia-giam', 'Giá cao trước']];
  const savedChip = on => `<a class="chip saved" href="${to('saved')}"${on ? ' aria-current="page"' : ''}${liked.size ? '' : ' hidden'}>${ico('heart')}Đã lưu <b>${liked.size}</b></a>`;
  const flatCards = list => list.map(p => card({ ...p, w: 0 })).join('');
  // Máy hẹp: hai cột đều để so giá. Số món lẻ thì một ô rộng mở đầu, hàng cuối không hở
  const duo = l => { const i = l.length % 2 ? l.findIndex(p => p.w) : -1; return [...(i < 0 ? [] : [l[i]]), ...l.filter((_, j) => j !== i).map(p => ({ ...p, w: 0 }))]; };

  let S = read(location.search), run = 0, bo = null; // bo: món vừa bỏ tim ở mục Đã lưu, còn hoàn tác được
  { const q = new URLSearchParams(location.search), z = new URLSearchParams(link(S).split('?')[1]); // đường dẫn gõ tay có phần không nhận ra: sửa lại cho khớp màn hình
    if (['tim', 'loai', 'mau', 'gia', 'xep'].some(k => q.get(k) && q.get(k) !== z.get(k))) try { history.replaceState(history.state, '', link(S) + location.hash); } catch {} }
  const draw = then => { const s = S, all = base(s), saved = !s.q && s.c === 'saved';
    const few = all.length < 5, hs = few ? [] : Object.keys(HUE).filter(k => all.some(p => toneIn(p, k))), gs = few ? [] : ranges(all); // dưới năm món thì nhìn là thấy hết, bộ lọc chỉ thêm rối
    // Lọc theo mọi màu món đó có; món có ảnh đúng màu đứng trước
    const got = all.filter(p => (!s.hue || toneIn(p, s.hue)) && inR(p, s.gia)).sort((a, b) => s.hue ? (b.h === s.hue) - (a.h === s.hue) : 0), n = got.length;
    // Xếp theo giá, kết quả tìm kiếm, món đã lưu: mọi ô bằng nhau để dễ so. Còn lại xếp ô rộng xen ô hẹp
    const list = s.xep ? [...got].sort((a, b) => (a.p - b.p) * (s.xep === 'gia-tang' ? 1 : -1)) : got, even = s.xep || s.q || saved;
    const cat = CATS.find(x => x[0] === s.c), noun = s.q ? 'món' : saved ? 'món đã lưu' : cat ? cat[8] : 'sản phẩm', hit = s.q ? ` khớp “${safe(s.q)}”` : '';
    const title = n ? `${n} ${noun}${hit}` : saved && !s.hue && !s.gia ? 'Chưa lưu món nào' : `Không có ${noun} nào${hit}`;
    const on = [s.hue && ['hue', HUE[s.hue][1]], s.gia && ['gia', gl(s.gia)]].filter(Boolean), clear = on.length > 1 ? '<button class="link" data-clear>Bỏ hết bộ lọc</button>' : '';
    const F = (hs.length > 1 ? `<div class="grp" role="group" aria-label="Lọc theo màu"><span>Màu</span><div>${hs.map(k => { const me = k === s.hue;
        return `<button class="hue${'nau den xanh'.includes(k) ? ' dk' : ''}" id="f-${k}" data-hue="${me ? '' : k}" aria-pressed="${me}"${me || all.some(p => toneIn(p, k) && inR(p, s.gia)) ? '' : ' disabled'} aria-label="Màu ${HUE[k][1].toLowerCase()}"><i style="background:${HUE[k][0]}"></i><span>${HUE[k][1]}</span></button>`; }).join('')}</div></div>` : '')
      + (gs.length > 1 ? `<div class="grp" role="group" aria-label="Lọc theo giá"><span>Giá</span><div>${gs.map((g, i) => { const me = s.gia && gv(g) === gv(s.gia);
        return `<button class="chip" id="f-g${i}" data-gia="${me ? '' : gv(g)}" aria-pressed="${!!me}"${me || all.some(p => inR(p, g) && (!s.hue || toneIn(p, s.hue))) ? '' : ' disabled'}>${gl(g)}</button>`; }).join('')}</div></div>` : '');
    const sort = n && all.length > 1 ? `<label class="sort">${ico('sort')}<span class="sr">Sắp xếp</span><select id="xep">${SORT.map(([v, t]) => `<option value="${v}"${v === s.xep ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : '';
    const redo = '<button class="btn line" data-lai>Hoàn tác</button>', cards = (even ? list.map(p => ({ ...p, w: 0, dim: saved })) : NARROW.matches ? duo(list) : pack(list)).map(p => card(p, saved ? tone(p, liked.get(p.k)) : s.hue && p.h !== s.hue && toneIn(p, s.hue)));
    if (saved && bo) cards.splice(bo.at, 0, `<article class="card bo"><div class="tile"><div class="empty"><p>Đã bỏ lưu ${by[bo.k].n}</p>${redo}</div></div></article>`);
    const tiles = !n ? '' : `<h2 class="sr">Danh sách sản phẩm</h2><div class="grid" id="luoi">${cards.join('')}</div>`;
    // Không có món nào: nói vì sao và đưa lối ra. Tìm kiếm và đã lưu còn kèm bốn món bán chạy để trang không cụt
    const none = n ? '' : `<div class="empty">${on.length ? empty('search', `Không có ${noun} nào${hit} ${on.map(([k, t]) => k === 'hue' ? 'màu ' + t.toLowerCase() : 'giá ' + t.toLowerCase()).join(', ')}.`, `<div class="says">${on.map(([k, t]) => `<button class="chip" data-${k}="">Bỏ lọc ${k === 'hue' ? 'màu' : 'giá'}</button>`).join('')}${clear && '<button class="btn ink" data-clear>Bỏ hết bộ lọc</button>'}</div>`)
      : s.q ? empty('search', 'Thử tên món, chất liệu hoặc màu. Ví dụ:', `<div class="says">${['sofa', 'bàn ăn', 'ghế da', 'đèn bàn', 'tủ dưới 5 triệu'].map(t => `<a class="chip" href="danh-muc.html?tim=${encodeURIComponent(t)}">${t}</a>`).join('')}</div><div class="says"><button class="btn ink" data-open="search">Tìm từ khác</button><a class="btn line" href="${to('all')}">Xem tất cả ${P.length} sản phẩm</a></div>`)
      : empty('heart', `${bo ? `Đã bỏ lưu ${by[bo.k].n}. ` : ''}Bấm hình trái tim trên món bạn thích, món đó sẽ nằm ở đây để so và quay lại mua.`, `<div class="says">${bo ? redo : ''}<a class="btn ink" href="${to('all')}">Xem tất cả ${P.length} sản phẩm</a></div>`)}</div>
      ${on.length ? '' : `<h2 class="sub">Đang bán chạy</h2><div class="grid">${flatCards(BEST.slice(0, 4).map(k => by[k]))}</div>`}`;
    const html = `<div class="cat-head${s.q ? ' long' : ''}"><h1 id="h-view" tabindex="-1">${title}</h1>${!s.q && s.c === 'sale' && HAN ? `<p class="mat">${HAN}</p>` : ''}
        ${on.length ? `<div class="on" role="group" aria-label="Đang lọc">${on.map(([k, t]) => `<button class="chip" data-${k}="" aria-label="Bỏ lọc ${t.toLowerCase()}">${t}${ico('x')}</button>`).join('')}${n ? clear : ''}</div>` : ''}${savedChip(saved)}</div>
      ${!(F + sort) ? '' : NARROW.matches ? `<div class="dock">${F ? `<button data-open="loc" id="loc-btn">${ico('filter')}Lọc${on.length ? `<b>${on.length}</b>` : ''}</button>` : ''}${sort}</div>` : `<div class="tools">${F}${sort}</div>`}${tiles}${none}`;
    // Hình loại và mục menu đổi ngay khi bấm; phần còn lại đổi một lần khi ảnh đầu đã giải mã, nên không có lúc nào trống hay chớp
    const cur = !s.q && s.c;
    $$('a', tabs).forEach(a => a.dataset.loai === cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const at = $('[aria-current]', tabs); if (at && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: at.offsetLeft - (tabs.clientWidth - at.offsetWidth) / 2, behavior: view.children.length && !RM.matches ? 'smooth' : 'instant' });
    $$('.nav a').forEach(a => (cur && a.search && read(a.search).c === cur) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); // Theo phòng không có ?loai= nên không bao giờ được đánh dấu ở đây
    const id = ++run, next = document.createElement('div'), put = () => { if (id !== run) return; // đổi tiếp giữa chừng thì lần sau cùng thắng
      view.replaceChildren(...next.children);
      $('#loc-body').innerHTML = NARROW.matches ? F : ''; $('#loc-go').textContent = n ? `Xem ${n} món` : 'Không có món nào'; $('#loc [data-clear]').disabled = !on.length;
      document.title = `${s.q ? `Tìm “${s.q}”` : saved ? 'Đã lưu' : cat ? cat[1] : 'Tất cả sản phẩm'} · Khánh Linh`;
      then?.(); };
    next.innerHTML = html;
    const first = $$('img', next).slice(0, 8); first.forEach(i => i.loading = 'eager'); // ảnh đầu lưới tải ngay, không chờ tới lượt như ảnh lazy
    if (!view.children.length) return put();
    Promise.race([Promise.allSettled(first.map(i => i.decode())), new Promise(r => setTimeout(r, 500))]).then(put); };

  // Đổi màn hình tại chỗ. push: sang loại, từ khóa khác thì thêm một bước Back và nhớ chỗ đang cuộn của bước cũ; lọc và xếp chỉ sửa đường dẫn
  const note = y => { try { history.replaceState({ y }, ''); } catch {} }; // tệp mở thẳng từ ổ đĩa: trình duyệt không cho sửa lịch sử, trang vẫn chạy
  const go = (s, push, then) => { if (link(s) === link(S) && push) return;
    try { push && note(scrollY); history[push ? 'pushState' : 'replaceState'](push ? { y: 0 } : history.state, '', link(s)); } catch {}
    S = s; bo = null; draw(() => { const top = $('.cat-head').getBoundingClientRect().top - head.offsetHeight - 16;
      if (push) { if (tabs.getBoundingClientRect().top < head.offsetHeight) scrollTo({ top: 0, behavior: 'instant' }); } else if (top < 0) scrollBy({ top, behavior: RM.matches ? 'instant' : 'smooth' }); // lọc khi đang xem giữa lưới: về đầu lưới
      then?.(); if (!view.contains(document.activeElement) && !document.activeElement.closest('#loai, .head, dialog')) focus($('#h-view'));
      tell($('#h-view').textContent + (s.xep ? ', ' + SORT.find(x => x[0] === s.xep)[1].toLowerCase() : '')); }); };
  try { history.scrollRestoration = 'manual'; } catch {}
  addEventListener('pagehide', () => note(scrollY)); // sang trang sản phẩm rồi Back, hoặc tải lại: về đúng chỗ đang cuộn
  addEventListener('scrollend', () => note(scrollY)); // Forward cũng về đúng chỗ
  addEventListener('popstate', e => { const s = read(location.search), same = link(s) === link(S), at = () => scrollTo({ top: e.state?.y || 0, behavior: 'instant' });
    if (same && !e.state) return; // bấm liên kết # ngay trên trang này: để trình duyệt tự cuộn tới đích
    $$('dialog[open]').forEach(d => d.close()); // Back khi đang mở hộp: hộp thuộc màn hình cũ
    if (same) return at();
    S = s; bo = null; draw(() => { at(); tell($('#h-view').textContent); }); });
  sheet.addEventListener('close', () => focus($('#loc-btn') || $('#h-view'))); // nút Lọc được vẽ lại trong lúc tấm mở: tự trả focus về nút mới
  NARROW.addEventListener('change', () => { const was = sheet.open; was && sheet.close(); draw(() => was && focus($('#h-view'))); }); // xoay máy: bộ lọc chuyển giữa thanh trên lưới và tấm trượt
  draw(() => history.state?.y ? scrollTo({ top: history.state.y, behavior: 'instant' }) : note(scrollY));

  // Món đã lưu đổi, ở đây hoặc ở thẻ khác. Đang xem mục Đã lưu: món vừa bỏ rời lưới, ô của nó thành chỗ hoàn tác. Nơi khác chỉ sửa con số
  addEventListener('liked', () => { if (S.c !== 'saved' || S.q) return $('.saved')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: savedChip() }).firstChild);
    const hs = $$('#luoi .like'), at = hs.findIndex(b => b.dataset.like !== bo?.k && !isLiked(b.dataset.like)), k = hs[at]?.dataset.like;
    if (k) bo = { k, pick: hs[at].dataset.pick, at }; else if (bo && isLiked(bo.k)) bo = null;
    draw(() => { if (document.activeElement === document.body) focus($('[data-lai]') || $('#h-view')); if (k) tell(`Đã bỏ lưu ${by[k].n}. ${$('#h-view').textContent}`); }); });

  const back = id => () => focus(id && $('#' + id) || $('#h-view')); // nút lọc được vẽ lại: trả focus về đúng nút vừa bấm
  document.addEventListener('click', e => { const el = e.target.closest('button, a'), d = el?.dataset;
    if (!el) return;
    if (el.matches('a[href^="danh-muc.html"]') && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); const dlg = el.closest('dialog'); dlg && shut(dlg); return go(read(el.search), true); }
    if (!el.closest('#view, #loc')) return;
    if ('lai' in d && bo) { const { k, pick } = bo; bo = null; liked.set(k, own(k, pick)); saveLiked(); return draw(() => { focus($(`#luoi [data-like="${k}"]`)); tell(`Đã lưu lại ${by[k].n}`); }); }
    const g = el.closest('.grp'), now = el.getAttribute('aria-pressed') !== 'true'; if (g) $$('button', g).forEach(b => b.setAttribute('aria-pressed', b === el && now)); // nút lọc đổi ngay, lưới đổi khi ảnh sẵn sàng
    if ('hue' in d) go({ ...S, hue: d.hue }, false, back(el.id));
    if ('gia' in d) go({ ...S, gia: read('?gia=' + d.gia).gia }, false, back(el.id));
    if ('clear' in d) go({ ...S, hue: '', gia: null }, false, back(el.closest('dialog') ? 'loc-go' : 'h-view'));
  });
  view.addEventListener('change', e => e.target.id === 'xep' && go({ ...S, xep: e.target.value }, false, back('xep')));
}
}
