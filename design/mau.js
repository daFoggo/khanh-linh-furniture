// Trang mẫu component. Component vẽ bằng hàm của app.js và danh-muc.js; trạng thái ghim lấy từ chính CSS của web
{
// Ghim trạng thái: mỗi quy tắc có :hover, :focus, :active nhận thêm bộ chọn [data-preview~=…] ngay tại chỗ, nên thứ tự và độ mạnh của CSS giữ nguyên.
// CSS từng trang có vài quy tắc sửa khung trang (đầu trang, chân trang, main) và một lớp .on trùng tên với thông báo; ở đây bỏ đi để các trang không đè nhau
const PSEUDO = /:(?:(hover|focus|active)(?:-visible|-within)?|popover-(open))(?![\w-])/g, FRAME = /\.foot\b|\.head\b|\.logo|\.zalo-link|^main\b|^\.on$/;
let pinned = 0;
const walk = (box, page) => { for (let i = box.cssRules.length; i--;) { const r = box.cssRules[i], s = r.selectorText;
  if (page && s && FRAME.test(s)) { box.deleteRule(i); continue; }
  const own = s?.replace(/#hang(?= )/g, ':is(#hang, .m-ohang)'); // ô loại trong bảng Sản phẩm viết theo id: ô mẫu dùng chung quy tắc mà trang không có hai id giống nhau
  if (s && s.search(PSEUDO) >= 0) { r.selectorText = `${own}, ${own.replace(PSEUDO, (m, a, b) => `[data-preview~=${a || b}]`)}`; pinned++; } else if (own !== s) r.selectorText = own;
  if (r.cssRules && !r.media?.mediaText.includes('forced-colors')) walk(r, page); } };
[...document.styleSheets].forEach(s => { if (s.href) walk(s, !/(app|shapes|mau)\.css/.test(s.href)); });
console.assert(pinned > 60, 'mau.js: không ghim được trạng thái, chỉ có', pinned);

const css = getComputedStyle(document.documentElement), raw = n => css.getPropertyValue('--' + n).trim();
const put = (k, h) => { $(`[data-m="${k}"]`).innerHTML = h; };
const DEF = ['Mặc định', ''], HOVER = ['Rê chuột', 'hover'], FOCUS = ['Focus bàn phím', 'focus'], PRESS = ['Đang nhấn', 'hover active'], ST = [DEF, HOVER, FOCUS, PRESS];
const NONE = '<span class="m-khong">Không có</span>';
// f(a, s): a là thuộc tính ghim để gắn vào đúng phần tử, s là khóa trạng thái. Trả về rỗng khi web không có trạng thái đó
const cell = (f, s) => f(s && /^(hover|focus|active)/.test(s) ? `data-preview="${s}"` : '', s);
const table = (name, cols, rows) => `<div class="m-cuon" role="region" tabindex="0" aria-label="${name}"><table class="m-bang"><thead><tr><th scope="col">Kiểu</th>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${
  rows.map(([n, f]) => `<tr><th scope="row">${n}</th>${cols.map(([, s]) => `<td${s ? ' inert' : ''}>${cell(f, s) || NONE}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const plain = (name, heads, rows) => `<div class="m-cuon" role="region" tabindex="0" aria-label="${name}"><table class="m-bang"><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const box = (name, h, cls = '', dead) => `<div class="m-the ${cls}"${dead ? ' inert' : ''}><p class="m-lab">${name}</p>${h}</div>`;
const pin = (h, at, s) => h.replace(at, `data-preview="${s}" ${at}`); // gắn thuộc tính ghim vào HTML do hàm của web trả về
const has = (s, k) => s === k; let uid = 0;

/* Nền tảng */
const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const lum = (...cs) => { pen.clearRect(0, 0, 1, 1); cs.forEach(c => { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); }); const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (bg, fg) => { const a = lum(raw(bg)), b = lum(raw(bg), raw(fg)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
const so = (n, d = 2) => n.toLocaleString('vi-VN', { maximumFractionDigits: d }), floor = n => so(Math.floor(n * 100) / 100); // làm tròn xuống: 4,496 không thành 4,5
console.assert(Math.abs((lum('#fff') + .05) / (lum('#000') + .05) - 21) < .01, 'mau.js: phép đo tương phản lệch');
const verdict = (r, min) => !min ? 'Chỉ để trang trí' : r >= min ? 'Đạt' : `<span class="m-hut">Chưa đạt ${so(min)}</span>`;
put('cap', [['background', 'foreground', 'Chữ chính'], ['background', 'muted-foreground', 'Chữ phụ: chất liệu, gợi ý'], ['background', 'primary', 'Giá giảm, mục Đang giảm'], ['background', 'destructive', 'Lời báo lỗi dưới ô nhập'],
  ['primary', 'primary-foreground', 'Nút mua, nhãn giảm giá'], ['primary-hover', 'primary-foreground', 'Nút mua khi rê chuột'], ['primary-active', 'primary-foreground', 'Nút mua khi nhấn'], ['foreground', 'inverse-foreground', 'Nút đen, thông báo, chân trang'], ['inverse-hover', 'inverse-foreground', 'Nút đen khi rê chuột'],
  ['foreground', 'inverse-muted', 'Chữ phụ ở chân trang'], ['muted', 'foreground', 'Khối chọn đường, chip'], ['muted', 'muted-foreground', 'Chữ phụ trên nền xám'], ['muted', 'primary', 'Mục Đang giảm khi đang xem'], ['muted', 'destructive', 'Lời báo lỗi trong khối đơn'],
  ['accent', 'foreground', 'Chip khi rê chuột'], ['accent', 'muted-foreground', 'Nút đang chờ'], ['background', 'input', 'Viền ô nhập', 3], ['background', 'ring', 'Vòng focus', 3], ['background', 'success', 'Chấm Đang mở cửa', 3], ['like', 'inverse-foreground', 'Trái tim và số món đã lưu'], ['background', 'border', 'Đường kẻ chia hàng', 0],
].map(([bg, fg, use, min = 4.5]) => { const r = ratio(bg, fg); return `<div><div class="m-aa" style="background:var(--${bg});color:var(--${fg})">${min === 4.5 ? '<span aria-hidden="true">Aa</span>' : '<i></i>'}<b style="color:var(--${lum(raw(bg)) > .4 ? '' : 'inverse-'}foreground)">${floor(r)}</b></div><p><b>${use}</b></p><p><code>${bg}</code> và <code>${fg}</code></p><p>${verdict(r, min)}</p></div>`; }).join(''));
put('tong', [['sky', 'Trời'], ['blush', 'Hồng đất'], ['butter', 'Bơ'], ['leaf', 'Lá']].map(([k, n]) => `<div>${['', '-2', '-3'].map((s, i) => `<p style="background:var(--${k + s})"><span><b>${i ? '' : n + ' '}</b><code>${k + s}</code></span><b>${floor(ratio(k + s, 'foreground'))}</b></p>`).join('')}</div>`).join(''));

const TEXT = [['display', 'Tên trang ở trang chủ, đặt hàng, hỗ trợ', 'Nội thất có sẵn', 'tight', 600], ['heading', 'Tên khối', 'Đang bán chạy', 'tight', 600], ['title', 'Tên món ở trang sản phẩm, tên bước', 'Sofa Mây 3 chỗ', 'tight', 600], ['3xl', 'Giá ở khối mua, tên hộp', '16.900.000 ₫', 'snug', 700], ['2xl', 'Thành tiền, tiêu đề nhỏ', 'Thành tiền', 'snug', 600],
  ['lg', 'Tên món trong lưới, giá', 'Ghế ăn Càng Cua', 'snug', 600], ['base', 'Chữ thường, nút', 'Giao và lắp trong 2 đến 4 ngày làm việc', 'normal', 400], ['sm', 'Chất liệu, gợi ý, chip', 'Gỗ dẻ gai, chân thép', 'snug', 400], ['xs', 'Nhãn nhỏ, nhãn giảm ở điện thoại', '12 món', 'snug', 600]];
const px = (prop, v) => { const e = document.createElement('i'); e.style.cssText = `position:absolute;visibility:hidden;${prop}:${v}`; document.body.append(e); const n = parseFloat(getComputedStyle(e)[prop]); e.remove(); return so(n, 1) + 'px'; };
const live = () => {
  put('chu', plain('Cỡ chữ', ['Token', 'Mẫu', 'Ở màn này', 'Giá trị', 'Dùng cho'], TEXT.map(([k, use, say, l, w]) => [`<code>text-${k}</code>`, `<span style="font-size:var(--text-${k});line-height:var(--leading-${l});font-weight:${w}${w > 400 ? ';letter-spacing:var(--tracking-tight)' : ''}">${say}</span>`, px('font-size', `var(--text-${k})`), raw('text-' + k), use])));
  put('cach', plain('Khoảng cách', ['Token', 'Bề rộng', 'Ở màn này', 'Dùng cho'], [['pad', 'Lề ngoài của mọi khối'], ['inset', 'Đệm khối lớn có nền'], ['inset-sm', 'Đệm thẻ, cột hẹp, hộp thoại'], ['bleed', 'Đệm khối chỉ chứa lưới ô'], ['gap', 'Khe giữa các ô trong lưới'], ['head', 'Chiều cao đầu trang'], ['top', 'Khoảng hở dưới đầu trang'], ['sec', 'Khoảng giữa hai khối']].filter(([k]) => raw(k)).map(([k, use]) => [`<code>${k}</code>`, `<i class="m-thanh" style="width:var(--${k})"></i>`, px('width', `var(--${k})`), use])));
  put('goc', [['lg', 'Nút lúc đang nhấn, nhãn nhỏ trên ảnh'], ['xl', 'Ảnh nhỏ, ô nhập, lời nhắn trong hộp'], ['tile', 'Ô ảnh món, ô chọn'], ['card', 'Khung, thẻ lớn'], ['panel', 'Hộp thoại, sheet, khối thụt vào lề'], ['control', 'Nút, chip, nút icon, ô tìm kiếm: dáng viên thuốc'], ['full', 'Chấm màu, liên kết bỏ qua']].map(([k, use]) => `<div><div class="m-goc" style="border-radius:var(--radius-${k})"></div><p><code>radius-${k}</code> ${px('border-top-left-radius', `var(--radius-${k})`)}</p><p>${use}</p></div>`).join('')); };
live(); let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(live, 150); });
put('bong', [['2xl', 'Bảng Sản phẩm, thanh lọc nổi trên điện thoại']].map(([k, use]) => `<div><div class="m-bong" style="box-shadow:var(--shadow-${k})"></div><p><code>shadow-${k}</code></p><p>${use}</p></div>`).join(''));
put('dong', plain('Chuyển động', ['Token', 'Giá trị', 'Chạy thử', 'Dùng cho'], [['duration-fast', 'ease-out', 'Đổi màu nền, độ mờ'], ['duration-base', 'ease-out', 'Thông báo, thanh mua, gập mở'], ['duration-slow', 'ease-out', 'Hộp thoại mở ra'], ['duration-exit', 'ease-out', 'Hộp thoại đóng lại'], ['ease-out', 'ease-out', 'Mặc định cho thứ đi vào, đi ra'], ['ease-bouncy', 'ease-bouncy', 'Góc thẻ, dấu tích'], ['ease-springy', 'ease-springy', 'Chỉ cho hình biến dạng']].map(([k, e, use]) => [`<code>${k}</code>`, raw(k), `<div class="m-duong" style="--t:var(--${k.startsWith('d') ? k : 'duration-slow'});--e:var(--${e})"><i></i></div>`, use])) + '<button class="btn line mt-4" id="m-chay">Chạy thử</button>');
$('#m-chay').onclick = () => $('[data-m="dong"]').classList.toggle('m-chay');
const IC = { search: 'Tìm kiếm', user: 'Tài khoản', bag: 'Giỏ hàng', heart: 'Lưu món', plus: 'Thêm vào giỏ', check: 'Xong', x: 'Đóng, bỏ lọc', menu: 'Menu', truck: 'Giao hàng', tool: 'Lắp đặt', shield: 'Bảo hành', back: 'Đổi trả', card: 'Thanh toán', ruler: 'Kích thước', sort: 'Sắp xếp', go: 'Sang trang khác', chat: 'Zalo', pin: 'Showroom', down: 'Mở xuống', left: 'Quay lại', filter: 'Bộ lọc' };
put('icon', $$('symbol').map(s => s.id.slice(2)).map(k => `<li>${ico(k)}<p><b>${IC[k] || k}</b></p><p><code>i-${k}</code></p></li>`).join(''));
put('hinh', [['square', 'Chưa dùng'], ['circle', 'Bàn, điểm xuất phát'], ['cookie4', 'Dấu chữ i, sofa'], ['cookie6', 'Sofa, giường khi rê'], ['cookie9', 'Số trên giỏ, dấu tích'], ['cookie12', 'Nhãn giảm giá'], ['sunny', 'Bán chạy, ngày giao'], ['clover', 'Ghế, nơi giao'], ['flower', 'Đèn, ngày đang chọn'], ['pentagon', 'Giường'], ['gem', 'Tủ, cách trả']].map(([k, use]) => `<li><i class="m-hinh" style="clip-path:var(--s-${k})"></i><p><b>${use}</b></p><p><code>s-${k}</code></p></li>`).join(''));

/* Nút và hành động */
const WAIT = [...ST, ['Đang chờ', 'wait']], b = (cls, t) => (a, s) => `<button class="btn ${cls}" ${a}${has(s, 'wait') ? ' data-busy' : ''}>${t}</button>`;
const SOFA = by['sofa-xam'], CHAIR = by['ghe-den'], LAMP = by['den-xanh'], MANY = P.find(p => tones(p).length > 2) || SOFA;
put('btn', table('Nút chữ', WAIT, [['Mua, lớn', (a, s) => { const h = buyBtn(CHAIR).replace('<button', `<button ${a}`); return has(s, 'wait') ? h.replace('<button', '<button data-busy') : h; }], ['Mua', b('buy', 'Đặt cọc 30%')], ['Đen', b('ink', 'Xem sản phẩm')], ['Viền, có icon', b('line', `${ico('chat')}Nhắn Zalo`)]]));
const plus = (cls, h) => (a, s) => cls(h.replace('class="add', `${a} class="add${s === 'done' ? ' done' : ''}`));
put('nho', table('Nút thêm', [...ST, ['Vừa thêm', 'done']], [['Thêm, xanh', plus(h => h, addBtn(CHAIR, 0, 0, 1))], ['Thêm, trong hàng', plus(h => `<span class="rows">${h}</span>`, addBtn(CHAIR))]])
 + table('Nút icon và liên kết', ST, [['Icon', a => `<button class="icon" ${a} data-open="search" aria-label="Tìm kiếm">${ico('search')}</button>`], ['Icon có số', a => `<button class="icon" ${a} data-open="cart" aria-label="Giỏ hàng, 12 món">${ico('bag')}<b class="count">12</b></button>`],
  ['Chip bỏ lọc', a => `<div class="on"><button class="chip" ${a} aria-label="Bỏ lọc màu xám">Xám${ico('x')}</button></div>`], ['Liên kết', a => `<button class="link" ${a}>Hoàn tác</button>`]])
 + table('Nút giữ trạng thái chọn', [...ST, ['Đang chọn', 'on'], ['Không bấm được', 'off']], [
  ['Chip', (a, s) => `<span class="grp"><button class="chip" ${a}${s === 'off' ? ' disabled' : ''} aria-pressed="${s === 'on'}">Dưới 15 triệu</button></span>`],
  ['Lưu món', (a, s) => s === 'off' ? '' : `<span class="tile m-tim"><button class="like" ${a} aria-pressed="${s === 'on'}" aria-label="Lưu món">${ico('heart')}</button></span>`]]));
put('btn-kho', `<div class="w-64"><p class="m-lab">Chữ dài trong ô hẹp</p><button class="btn line">Đặt 12 món đang có trong giỏ và hẹn ngày giao</button></div><div><p class="m-lab">Hai lớp chữ, bấm thử</p>${buyBtn(LAMP)}</div><div inert><p class="m-lab">Đã thêm</p>${buyBtn(LAMP).replace('two"', 'two done"')}</div><div><p class="m-lab">Một nút cho cả phòng</p><button class="btn line two" data-all="${ROOMS[0][4]}"><span>Thêm cả 3 món</span><span aria-hidden="true">${ico('check')}Đã thêm</span></button></div>`);

/* Ô nhập */
const IN = [DEF, HOVER, FOCUS, ['Đã điền', 'full'], ['Lỗi', 'bad'], ['Lỗi, đang focus', 'focus bad']], bad = s => /bad/.test(s), hint = (s, id, good, err) => `<p class="hint" id="${id}">${bad(s) ? err : good}</p>`;
const fld = (label, el, good, err) => (a, s) => { const id = 'm-f' + ++uid; return `<div class="f"><label for="${id}">${label}</label>${el(`id="${id}" ${a} aria-describedby="${id}-h"${bad(s) ? ' aria-invalid="true"' : ''}`, s)}${hint(s, id + '-h', good, err)}</div>`; };
put('f', table('Ô điền', IN, [
  ['Một dòng', fld('Số điện thoại', (a, s) => `<input type="tel" autocomplete="off" ${a} value="${bad(s) ? '0912 34' : s === 'full' ? '0912 345 678' : ''}">`, 'Để đội giao gọi khi đến', 'Số di động có 10 chữ số, đang có 6')],
  ['Chọn', fld('Tỉnh, thành phố', (a, s) => `<select ${a}><option>${s === 'full' ? 'Hà Nội, nội thành' : 'Chọn nơi giao'}</option><option>Đà Nẵng</option></select>`, 'Phí và ngày giao tính theo nơi này', 'Chọn tỉnh, thành phố nơi giao')],
  ['Nhiều dòng', fld('Ghi chú <span>(không bắt buộc)</span>', (a, s) => `<textarea rows="2" ${a}>${s === 'full' || bad(s) ? 'Thang máy nhỏ, gọi trước 30 phút' : ''}</textarea>`, 'Ví dụ: thang máy nhỏ, cầu thang hẹp', 'Ghi chú tối đa 300 ký tự, đang có 312')]]));
const opt = (on, name) => (a, s) => `<label class="opt" ${s === 'focus' ? '' : a}><input type="radio" name="${name}${s}" ${s === 'focus' ? a : ''}${on ? ' checked' : ''}><b>${on ? 'Đặt cọc 30%' : 'Trả đủ'}</b><strong>${on ? '5.070.000 ₫' : '16.900.000 ₫'}</strong><span>${on ? 'Khi nhận trả nốt 11.830.000 ₫' : 'Khi nhận không phải trả thêm'}</span></label>`;
put('opt', table('Ô chọn một', [DEF, HOVER, FOCUS], [['Chưa chọn', opt(0, 'm-a')], ['Đang chọn', opt(1, 'm-b')]]));
put('day', [['Mặc định', '', 0], ['Rê chuột', 'hover', 0], ['Focus bàn phím', 'focus', 0], ['Đang chọn', '', 1], ['Đang chọn, focus', 'focus', 1]].map(([n, s, on], i) => box(n, `<label class="day" ${s === 'hover' ? 'data-preview="hover"' : ''}><input type="radio" name="m-ngay${s && i}${on}" ${s === 'focus' ? 'data-preview="focus"' : ''}${on ? ' checked' : ''}><span class="disc"><i></i><b>${28 + (i % 3)}/12</b></span><span class="lab">${['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Hai', 'Thứ Ba'][i]}</span></label>`, '', s)).join('') + '<p class="wait-day">Chọn tỉnh, thành phố ở trên để thấy các ngày giao được</p>');
put('nhap-nho', table('Tìm kiếm, sắp xếp, số lượng', ST, [
  ['Nút tìm', (a, s) => `<button class="search-btn" ${a} data-open="search" aria-label="Tìm kiếm sản phẩm">${ico('search')}<span>Tìm kiếm</span></button>`],
  ['Ô tìm', (a, s) => s && s !== 'focus' ? '' : `<form class="search-form" ${a} onsubmit="return false">${ico('search')}<input type="search" placeholder="Ví dụ: ghế" aria-label="Ô tìm mẫu" autocomplete="off"></form>`],
  ['Sắp xếp', (a, s) => s === 'hover active' ? '' : `<div class="tools" style="margin:0"><label class="sort" ${s === 'hover' ? a : ''}>${ico('sort')}<span class="sr">Sắp xếp</span><select ${s === 'focus' ? a : ''}><option>Nổi bật</option><option>Giá thấp trước</option></select></label></div>`],
  ['Số lượng', (a, s) => `<div class="qty" style="width:fit-content"><button aria-label="Bớt một">−</button><span>2</span><button ${a} aria-label="Thêm một">+</button><button class="del">Bỏ ra</button></div>`]]));
const [, , T3 = tones(MANY)[1]] = tones(MANY), pic = t => t[3] ? tight(t[3], '', '', '72px') : cut(MANY, '', '', '', '72px');
put('mau', table('Chọn màu', [...ST, ['Đang chọn', 'on'], ['Không có món', 'off']], [
  ['Chấm lọc', (a, s) => `<div class="grp" role="group" aria-label="Lọc mẫu"><button class="hue" ${a} aria-pressed="${s === 'on'}"${s === 'off' ? ' disabled' : ''} aria-label="Màu vàng cam"><i style="background:${HUE.vang[0]}"></i></button></div>`],
  ['Chấm chọn màu', (a, s) => s === 'off' ? '' : `<div class="tones"><button ${a} aria-pressed="${s === 'on'}" aria-label="Màu ${T3[1].toLowerCase()}"><i style="background:${T3[0]}"></i></button></div>`],
  ['Ô ảnh màu', (a, s) => s === 'off' ? '' : `<div class="sp-tones"><div><button ${a} aria-pressed="${s === 'on'}" aria-label="Màu ${T3[1].toLowerCase()}">${pic(T3)}<i class="ok">${ico('check')}</i></button></div></div>`]]));

/* Điều hướng */
const NAV = [...ST, ['Đang xem', 'on']], cur = s => s === 'on' ? ' aria-current="page"' : '';
put('nav', table('Đầu trang', [...ST, ['Bảng đang mở', 'open'], ['Đang xem', 'on']], [
  ['Sản phẩm', (a, s) => `<div class="nav"><button class="prod" ${a}${s ? '' : ' popovertarget="hang"'}>Sản phẩm</button>${s === 'open' ? '<i data-preview="open" hidden></i>' : s === 'on' ? '<i hidden><b aria-current="page"></b></i>' : ''}</div>`],
  ['Theo phòng', (a, s) => s === 'open' ? '' : `<div class="nav"><a href="phong.html" ${a}${cur(s)}>Theo phòng</a></div>`],
  ['Đang giảm', (a, s) => s === 'open' ? '' : `<div class="nav"><a class="hot" href="${to('sale')}" ${a}${cur(s)}>Đang giảm</a></div>`]])
 + table('Trong nội dung', NAV, [
  ['Quay lại', (a, s) => s === 'on' ? '' : `<a class="back" href="index.html" ${a} style="margin:0">${ico('left')}<span>Xem tiếp hàng</span></a>`],
  ['Đã lưu', (a, s) => `<a class="chip saved" href="${to('saved')}" ${a}${cur(s)}>${ico('heart')}Đã lưu <b>3</b></a>`], ['Tên phòng', (a, s) => `<div class="room-tabs"><button ${a} aria-pressed="${s === 'on'}">Phòng khách</button></div>`],
  ['Chân trang', (a, s) => s === 'on' ? '' : `<div class="m-toi foot-links" style="display:block;border:0"><a href="ho-tro.html#bao-hanh" ${a}${s === 'focus' ? ' style="outline-color:var(--inverse-foreground)"' : ''}>Bảo hành, đổi trả</a></div>`]]));
const shape = (c, s, on) => DM.tab(c, '72px').replace('<a ', `<a ${s ? `data-preview="${s}" ` : ''}${on ? 'aria-current="page" ' : ''}`);
const H = $$('#hang a'), hangCell = (i, s, on) => H.at(i).outerHTML.replace(/ aria-current="[^"]*"/, '').replace('<a ', `<a ${s ? `data-preview="${s}" ` : ''}${on ? 'aria-current="page" ' : ''}`);
$('[data-m="hang"]').style.setProperty('--d', getComputedStyle($('#hang')).getPropertyValue('--d'));
put('hang', [...ST, ['Đang xem', '', 1]].map(([n, s, on], i) => box(n, hangCell(i, s, on), '', s)).join('') + box('Tất cả', hangCell(-1)));
put('loai', [...ST, ['Đang xem', '', 1]].map(([n, s, on], i) => box(n, shape(CATS[1 + i], s, on), '', s)).join('') + box('Tất cả', DM.tab(['all', 'Tất cả'])));
put('phong', `<div class="phongs m-hang gap-x-8 gap-y-2">${[...ST, ['Đang xem', '', 1]].map(([n, s, on], i) => { const r = ROOMS[i % 4]; return box(n, `<a href="${roomUrl(i % 4)}" style="--s0:var(--s-circle);--s1:var(--s-${['cookie4', 'sunny', 'clover', 'gem'][i % 4]})" ${s ? `data-preview="${s}"` : ''}${on ? ' aria-current="page"' : ''}><img src="img/${r[1]}-m.webp" alt="" width="1000" height="1000" loading="lazy" style="object-position:${r[3]}"><span class="lab">${r[0]}</span></a>`, '', s); }).join('')}</div>`);
put('cau', `<details open><summary>Nhà ở tầng cao, không có thang máy thì sao?</summary><p>Ghi vào ô ghi chú khi đặt. Shop gọi lại để hẹn cách chuyển trước ngày giao.</p></details><details><summary>Mặc định: bấm để mở</summary><p>Phần trả lời trượt xuống trong 200 ms.</p></details><details inert><summary data-preview="hover">Rê chuột</summary></details><details inert><summary data-preview="focus">Focus bàn phím</summary></details>`);

put('muc', `<nav class="muc" aria-label="Mục lục mẫu" style="margin:0;padding:0">${[['giao-hang', 'sky', 'cookie4', 'cookie6', '2–4', 'ngày làm việc', 'Giao hàng'], ['bao-hanh', 'leaf', 'gem', 'clover', RULE.bh[0], 'tháng', 'Bảo hành'], ['doi-tra', 'butter', 'sunny', 'flower', RULE.tra, 'ngày', 'Đổi trả'], ['hoi-dap', 'blush', 'clover', 'cookie4', '', 'chat', 'Hỏi đáp'], ['showroom', 'sky', 'pentagon', 'sunny', '', 'pin', 'Showroom']]
  .map(([id, c, s0, s1, so, t, lab]) => `<a href="ho-tro.html#${id}" style="--bg:var(--${c}-2);--on:var(--${c}-3);--s0:var(--s-${s0});--s1:var(--s-${s1});--r:60deg"><span class="hinh"><i class="shape"></i>${so ? `<b>${so}</b><small>${t}</small>` : ico(t)}</span><span class="lab">${lab}</span></a>`).join('')}</nav>`);

/* Hiển thị món */
const flat = p => ({ ...p, w: 0 }), C = card(flat(CHAIR));
put('card', [box('Mặc định', C), box('Rê chuột vào thẻ', pin(C, 'class="card', 'hover'), '', 1), box('Focus vào ảnh', pin(C, 'class="see', 'focus'), '', 1), box('Focus vào nút thêm', pin(C, 'class="add', 'focus'), '', 1),
  box('Rê vào nút thêm', pin(pin(C, 'class="card', 'hover'), 'class="add', 'hover'), '', 1), box('Đang nhấn nút thêm', pin(pin(C, 'class="card', 'hover'), 'class="add', 'hover active'), '', 1), box('Vừa thêm', pin(C, 'class="card', 'hover').replace('class="add', 'class="add done'), '', 1), box('Đã lưu', C.replace('aria-pressed="false"', 'aria-pressed="true"'), '', 1)].join(''));
const SCENE = by.thu, OFF = by['ghe-da-xoay'];
put('card-kieu', [box('Ô rộng, nền theo loại', card(SOFA), 'wide'), box('Đang giảm', card(flat(OFF))), box('Nhiều màu', card(flat(MANY))), box('Ô rộng, ảnh phòng', card({ ...by.reu, w: 1 }), 'wide'), box('Ảnh phòng', card(flat(SCENE))), box('Đang lọc theo màu', card(flat(MANY), T3))].join(''));
const dead = h => h.replace(/ srcset="[^"]*"/g, '').replace(/ src="[^"]*"/g, ' src="data:,"').replace('loading="lazy"', '');
put('card-kho', [box('Tên và chất liệu dài, giá lớn', card({ ...flat(by['sofa-goc']), n: 'Sofa góc Bến kéo dài, tay vịn bên phải, kèm hai gối tựa', m: 'Vải xám chống bẩn dệt hai lớp, chân gỗ sồi sơn mờ, đệm mút dày', p: 121200000, o: 134900000 })), box('Có kích thước, ở mục Đã lưu', card({ ...flat(CHAIR), dim: 1 })), box('Ảnh hỏng', dead(card(flat(LAMP)))), box('Ảnh đang tải', card(flat(by['ban-goc'])).replace(/<img[^>]*>/, ''))].join(''));
put('sale', ['sofa-da-bo', 'ghe-da-xoay', 'tu-vay'].map((k, i) => { const h = card({ ...flat(by[k]), slim: 1 }); return i === 1 ? pin(h, 'class="card', 'hover').replace('<article', '<article inert') : h; }).join(''));
const step = (n, max) => `<div class="qty"><button aria-label="Bớt một">−</button><span>${n}</span><button aria-label="Thêm một"${max ? ' aria-disabled="true"' : ''}>+</button><button class="del">Bỏ ra</button></div>`;
put('row', `<div><p class="m-lab">Trong danh sách phòng và kết quả tìm: mặc định, đang giảm, ảnh phòng, tên dài</p><ul class="rows">${row(CHAIR, addBtn(CHAIR))}${row(OFF, addBtn(OFF))}${row(SCENE, addBtn(SCENE))}${row({ ...LAMP, n: 'Đèn bàn Nấm sơn xanh dây giật, bản cao cho bàn làm việc rộng' }, addBtn(LAMP))}</ul></div>
  <div id="m-gio"><p class="m-lab">Trong giỏ: một món, nhiều món, đủ 99, ảnh hỏng, vừa bỏ ra</p><ul class="rows">${row(CHAIR, step(1))}${row({ ...OFF, p: OFF.p * 2, o: 0, times: `2 × ${vnd(OFF.p)}` }, step(2))}${row({ ...LAMP, p: LAMP.p * 99, times: `99 × ${vnd(LAMP.p)}. Tối đa 99 món mỗi loại` }, step(99, 1))}${dead(row(by.tab, step(1)))}<li class="undo"><p>Đã bỏ ${SOFA.n}</p><button class="link">Hoàn tác</button></li></ul></div>`);
put('gia', plain('Giá và nhãn', ['Kiểu', 'Trong lưới', 'Ở khối mua'], [['Giá thường', price(CHAIR), `<div class="qv-buy" style="padding:0">${price(CHAIR)}</div>`], ['Giá giảm', price(OFF), `<div class="qv-buy" style="padding:0">${price(OFF)}</div>`], ['Nhãn giảm', `<span class="tile size-20 place-items-center">${off(OFF)}</span>`, NONE], ['Có nhiều màu', dots(MANY), NONE], ['Ảnh theo màu đang lọc', `<span class="dots has"><i style="background:${T3[0]}"></i>${T3[1]}</span>`, NONE]]));
const goods = OFF.p + CHAIR.p, [dep, rest] = split(goods);
put('tien', `<dl class="sums"><div><dt>Tiền hàng, 2 món</dt><dd>${vnd(goods)}</dd></div><div><dt>Giao và lắp nội thành</dt><dd>${fee(goods) ? vnd(fee(goods)) : 'Miễn phí'}</dd></div><div class="total"><dt>Thành tiền</dt><dd>${vnd(goods + fee(goods))}</dd></div></dl><p class="dep">Cọc ${RULE.coc * 100}% tiền hàng: <b>${vnd(dep)}</b>, trả nốt <b>${vnd(rest)}</b> khi nhận.</p>`);

/* Phản hồi */
const toi = (n, goods) => { const f = fee(goods); return box(n, `<div class="tien-do${f ? '' : ' full'}" style="--p:${Math.min(100, goods / RULE.free * 100)}%;padding:0;scrollbar-gutter:auto"><p>${f ? `Mua thêm <b>${vnd(RULE.free - goods)}</b> để được miễn phí giao và lắp` : `${ico('check')}Đơn này được miễn phí giao và lắp`}</p><i aria-hidden="true"></i></div>`); };
put('tien-do', toi('Mới bắt đầu', 4e5) + toi('Giữa chừng', 29e5) + toi('Đủ mức', RULE.free));
const roomPic = `<img src="img/${ROOMS[0][1]}-m.webp" alt="" width="1000" height="1000" loading="lazy">`;
put('cho', [box('Ảnh phòng đang đổi, quá 0,4 giây', `<div class="m-tinh"><div class="room-photo loading">${roomPic}<i class="loader"></i></div></div>`), box('Ảnh phòng hỏng', `<div class="m-tinh"><div class="lead-photo no-img" style="min-height:0;aspect-ratio:3/2">${roomPic.replace(/ src="[^"]*"/, ' src="data:,"')}</div></div>`), box('Nút đang gửi đơn', `<div><button class="btn buy big" data-busy>Đặt cọc 5.070.000 ₫</button></div>`)].join(''));
const no = (n, h) => box(n, `<div class="empty m-khung">${h}</div>`);
put('trong', no('Giỏ', empty('bag', 'Giỏ đang trống. Món bạn thêm sẽ nằm ở đây.', `<a class="btn ink" href="${to('all')}">Xem sản phẩm</a>`)) + no('Tìm không thấy', empty('search', 'Không có món nào khớp “tủ lạnh”. Thử một trong các từ này:', `<div class="says">${['sofa', 'bàn ăn', 'ghế', 'đèn', 'tủ'].map(s => `<a class="chip" href="danh-muc.html?tim=${encodeURIComponent(s)}">${s}</a>`).join('')}</div>`)) + no('Chưa lưu món nào', empty('heart', 'Chưa lưu món nào. Bấm hình trái tim trên món bạn thích, món đó sẽ nằm ở đây để so và quay lại mua.', `<a class="btn ink" href="${to('all')}">Xem tất cả ${P.length} sản phẩm</a>`)));
const note = (t, btn = '<button data-open="cart">Xem giỏ</button>') => `<div class="m-tinh"><div class="toast on"><span class="tick">${ico('check')}</span><span>${t}</span>${btn}</div></div>`;
put('bao', [box('Đã thêm vào giỏ', note('Đã thêm Ghế ăn Càng Cua')), box('Tên dài, mất lưu trữ', note('Đã thêm Tủ đầu giường Nếp, màu nâu gỗ. Giỏ sẽ mất khi đóng trang')), box('Lời nhắn trong hộp', '<p class="m-ghi">Đã chép câu hỏi. Dán vào ô chat Zalo là xong.</p>'),
  box('Lỗi gửi đơn, ngay trên nút', '<div class="pay" style="margin:0"><p class="loi">Chưa gửi được đơn. Kiểm tra mạng rồi bấm lại, hoặc gọi 0900\u00a0000\u00a0000.</p><button class="btn buy big">Đặt cọc 5.070.000 ₫</button></div>'), box('Bước chưa xong, đã xong', `<div class="m-hang">${['', ' ok'].map(o => `<div class="step${o}" style="display:block;padding:0;border:0"><span class="mark" style="--c:var(--sky-2);--on:var(--sky-3);--s:var(--s-cookie4)" aria-hidden="true">${ico('user')}${ico('check')}</span></div>`).join('')}</div>`),
  box('Thanh mua khi nút chính đã khuất', `<div class="m-tinh"><div class="sp-bar on one"><i class="th">${mini(cut(LAMP, '', '', '', '48px'))}</i><p><b>${LAMP.n}</b><span>${LAMP.m}</span><em>${vnd(LAMP.p)}</em></p>${price(LAMP)}${buyBtn(LAMP).replace(' big', '')}</div></div>`, 'm-dai')].join(''));

/* Lớp phủ */
put('phu', `<button class="btn line" data-open="cart">Giỏ hàng</button><button class="btn line" data-add="den-cau" data-open="cart">Thêm Đèn bàn Trăng rồi mở giỏ</button><button class="btn line" data-open="search">Tìm kiếm</button><button class="btn line" data-open="menu">Menu điện thoại</button><button class="btn line" data-open="loc">Bộ lọc điện thoại</button><button class="btn line" data-qv="${LAMP.k}">Xem nhanh, một màu</button><button class="btn line" data-qv="${MANY.k}">Xem nhanh, nhiều màu</button><button class="btn line" data-qv="${SCENE.k}">Xem nhanh, chỉ có ảnh phòng</button>`);

$('#loc-body').innerHTML = `<div class="grp" role="group" aria-label="Lọc theo màu"><span>Màu</span><div>${Object.values(HUE).map(([c, n]) => `<button class="hue" aria-pressed="false"><i style="background:${c}"></i><span>${n}</span></button>`).join('')}</div></div><div class="grp" role="group" aria-label="Lọc theo giá"><span>Giá</span><div>${['Dưới 15 triệu', '15 đến 20 triệu', 'Từ 20 triệu'].map(t => `<button class="chip" aria-pressed="false">${t}</button>`).join('')}</div></div>`;
$('#loc').addEventListener('click', e => { const b = e.target.closest('.grp button'), all = b ? $$('button', b.closest('.grp')) : e.target.closest('[data-clear]') ? $$('#loc .grp button') : [], now = b?.ariaPressed !== 'true'; all.forEach(x => x.setAttribute('aria-pressed', x === b && now)); $('#loc [data-clear]').disabled = !$('#loc [aria-pressed=true]'); if (all.length && !b) $('#loc .ink').focus(); });

/* Nên và không nên */
const pair = (h, yes, y, bad, n) => `<div><h3>${h}</h3><figure inert><div>${yes}</div><figcaption><b>${ico('check')}Nên</b>${y}</figcaption></figure><figure inert><div>${bad}</div><figcaption><b>${ico('x')}Không nên</b>${n}</figcaption></figure></div>`, B = (c, t) => `<button class="btn ${c}">${t}</button>`;
put('nen', pair('Một nút xanh mỗi màn', B('buy', 'Đặt hàng') + B('line', 'Nhắn Zalo'), 'Nút xanh chỉ ra việc chính.', B('buy', 'Đặt hàng') + B('buy', 'Hỏi qua Zalo'), 'Hai nút xanh giành nhau.')
  + pair('Giá giảm', price(OFF), 'Giá mới cùng xanh với nút mua, giá cũ gạch ngang.', `<p class="price" style="color:var(--destructive)">${vnd(OFF.p)}</p>`, 'Màu đỏ là màu của lỗi, và thiếu giá cũ để so.')
  + pair('Chữ trên nút', B('ink', 'Xem tất cả sản phẩm'), 'Nói đúng việc sẽ xảy ra.', B('ink', 'Khám phá ngay'), 'Không biết bấm vào thì tới đâu.')
  + pair('Lời báo lỗi', '<div class="f"><input aria-invalid="true" aria-label="Số điện thoại" value="0912 34"><p class="hint">Số di động có 10 chữ số, đang có 6</p></div>', 'Nói sai ở đâu và cần gì.', '<div class="f"><input aria-invalid="true" aria-label="Số điện thoại" value="0912 34"><p class="hint">Dữ liệu không hợp lệ</p></div>', 'Khách không biết sửa thế nào.')
  + pair('Góc lồng nhau', '<div class="m-vo"><i></i></div>', 'Góc trong bằng góc ngoài trừ khoảng đệm.', '<div class="m-vo"><i class="rounded-card"></i></div>', 'Hai góc bằng nhau làm viền dày mỏng không đều.')
  + pair('Màn hình trống', `<div class="empty" style="padding:0">${empty('bag', 'Giỏ đang trống. Món bạn thêm sẽ nằm ở đây.', B('ink', 'Xem sản phẩm'))}</div>`, 'Có câu giải thích và một lối đi tiếp.', '<p>Không có dữ liệu</p>', 'Khách dừng lại ở đây.'));

/* Màn ví dụ */
put('tabs', CATS.map(c => DM.tab(c, '(max-width: 767px) 72px, 9vw')).join(''));
put('man', BEST.slice(0, 4).map(k => card(flat(by[k]))).join(''));
$('main').insertAdjacentHTML('beforeend', facts());

/* Dòng "Viết bằng" dưới tên component: đọc thẳng COMPONENTS.md, để người và agent xem cùng một nguồn */
const md = t => t.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;').replace(/`([^`]+)`/g, '<code>$1</code>');
fetch('COMPONENTS.md').then(r => r.ok ? r.text() : '').then(t => { const at = {};
  for (const [, name, how, when, id] of t.matchAll(/^\| ([^|]+) \| ([^|]+) \| ([^|]+) \| `@mau\.html#([\w-]+)` \|\r?$/gm)) (at[id] ||= []).push(`<li><b>${md(name)}</b><span>${md(how)}</span><span>${md(when)}</span></li>`);
  for (const id in at) { const h = document.getElementById(id === 'lop-phu' ? 'h-lp' : id); h?.insertAdjacentHTML('afterend', `<ul class="m-viet" aria-label="Viết bằng">${at[id].join('')}</ul>`); }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }).catch(() => {});

showLiked($('[data-m="man"]')); $('#m-gio').addEventListener('click', e => e.target.closest('.qty, .undo') && e.preventDefault());
document.fonts.ready.then(() => $$('[data-busy]').forEach(x => busy(x, true))); // bề rộng nút đo sau khi phông đã sẵn
}
