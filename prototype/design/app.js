// Dữ liệu mẫu: tên, giá, màu và kích thước là minh họa.
// k: khóa ảnh, c: loại, h: nhóm màu để lọc, t: tên màu nếu khác tên nhóm, sz: rộng, sâu, cao (cm)
// Màu khác của từng món và ảnh thêm nằm ở anh-mon.js (ANH)
// m: chất liệu. Món có nhiều màu thì không ghi màu ở đây, vì màu đổi theo lựa chọn
// b: khung món đồ trong ảnh 1000px [x, y, rộng, cao], s: bề rộng món đồ so với ô (%)
// w: ô rộng 2 cột, scene: món chỉ có trong ảnh phòng (ô lưới dùng ảnh cắt img/t-*), at: object-position, z: phóng ảnh phòng vào đúng món
const IMG = 'img/', MON = 'img/mon/', ZALO = 'https://zalo.me/0900000000';
const P = [
  { k: 'sofa-xam', c: 'sofa', h: 'xam', t: 'Xám nhạt', n: 'Sofa Mây 3 chỗ', m: 'Vải, chân gỗ', p: 16900000, d: '#c9c8cb', sz: [210, 90, 82], b: [60, 387, 880, 405], s: 84, w: 1 },
  { k: 'sofa-da-bo', c: 'sofa', h: 'nau', t: 'Caramel', n: 'Sofa Đồng 3 chỗ', m: 'Bọc da', p: 31100000, o: 38900000, d: '#a9692c', sz: [226, 92, 78], b: [60, 420, 880, 339], s: 86, w: 1 },
  { k: 'sofa-xanh', c: 'sofa', h: 'xanh', t: 'Xanh lam', n: 'Sofa Sông 3 chỗ', m: 'Vải xanh lam, chân gỗ', p: 14500000, d: '#7189a8', sz: [198, 88, 86], b: [60, 404, 880, 490], s: 76, w: 1 },
  { k: 'sofa-vang', c: 'sofa', h: 'vang', t: 'Vàng nghệ', n: 'Sofa Nghệ 2 chỗ', m: 'Vải, lưng rút nút', p: 13900000, d: '#c79a1b', sz: [162, 86, 88], b: [60, 374, 880, 526], s: 70, w: 1 },
  { k: 'sofa-goc', c: 'sofa', h: 'xam', n: 'Sofa góc Bến', m: 'Vải xám chống bẩn, chân gỗ', p: 21200000, o: 24900000, d: '#a8a3a0', sz: [262, 160, 84], b: [60, 395, 880, 386], s: 88, w: 1 },
  { k: 'sofa-ba', c: 'sofa', h: 'xam', n: 'Sofa Phố 3 chỗ', m: 'Vải, đế gỗ', p: 19900000, d: '#9b9893', sz: [218, 94, 80], b: [60, 399, 879, 382], s: 88, w: 1 },
  { k: 'ghe-nhung-cam', c: 'ghe', h: 'vang', t: 'Cam gạch', n: 'Ghế ăn Gạch', m: 'Nhung, chân thép', p: 3290000, d: '#a94a1d', sz: [52, 56, 84], b: [186, 100, 627, 800], s: 62, w: 1 },
  { k: 'ghe-khung-go', a: 1, c: 'ghe', h: 'kem', t: 'Trắng', n: 'Ghế thư giãn Khung', m: 'Vải, khung màu đồng', p: 7900000, d: '#e4e4e4', sz: [72, 78, 82], b: [129, 100, 742, 800], s: 72, w: 1 },
  { k: 'ghe-da-xoay', c: 'ghe', h: 'nau', t: 'Nâu cognac', n: 'Ghế xoay Hạt Dẻ', m: 'Da, chân xoay', p: 9730000, o: 13900000, d: '#8a5433', sz: [68, 70, 88], b: [188, 100, 623, 800], s: 66 },
  { k: 'ghe-den', c: 'ghe', h: 'den', n: 'Ghế ăn Càng Cua', m: 'Gỗ dẻ gai', p: 2690000, d: '#17181a', sz: [50, 52, 80], b: [192, 100, 616, 799], s: 62 },
  { k: 'ghe-dan', c: 'ghe', h: 'nau', n: 'Ghế ăn Nan', m: 'Khung gỗ nâu, mặt ngồi đan', p: 2490000, d: '#4a2a20', sz: [46, 50, 86], b: [232, 100, 535, 800], s: 54 },
  { k: 'ghe-kem', c: 'ghe', h: 'kem', n: 'Ghế ăn Sò', m: 'Vải kem, chân gỗ nâu đỏ', p: 2890000, d: '#e6dfd2', sz: [50, 56, 82], b: [217, 100, 567, 800], s: 58 },
  { k: 'ghe-xanh-reu', c: 'ghe', h: 'xam', t: 'Xám xanh', n: 'Ghế ăn Vòm', m: 'Vải, chân gỗ đen', p: 3190000, d: '#7f8885', sz: [52, 56, 80], b: [213, 100, 573, 799], s: 58 },
  { k: 'ghe-canh', c: 'ghe', h: 'xanh', t: 'Xanh navy', n: 'Ghế bành Đêm', m: 'Nhung, chân gỗ', p: 8900000, d: '#17345f', sz: [78, 82, 90], b: [120, 100, 760, 800], s: 78, w: 1 },
  { k: 'ghe-tron', c: 'ghe', h: 'xam', t: 'Xám bạc', n: 'Ghế xoay Ốc', m: 'Vải, đế xoay', p: 7600000, o: 9500000, d: '#cfccc5', sz: [84, 80, 76], b: [87, 100, 826, 799], s: 78 },
  { k: 'ban-tra-tron', c: 'ban', h: 'nau', n: 'Bàn trà Đĩa', m: 'Mặt óc chó, chân gỗ dẻ gai', p: 4900000, d: '#5d2c1c', sz: [90, 90, 42], b: [60, 284, 880, 616], s: 84 },
  { k: 'ban-tra-doi', c: 'ban', h: 'nau', n: 'Bộ hai bàn trà Lá', m: 'Gỗ công nghiệp, màu linh sam', p: 5200000, d: '#8d745f', sz: [80, 50, 45], b: [60, 295, 880, 605], s: 62, w: 1 },
  { k: 'ban-an-tron', c: 'ban', h: 'nau', n: 'Bàn ăn Vành 4 người', m: 'Gỗ, màu hạt dẻ đậm', p: 8400000, d: '#33221d', sz: [110, 110, 75], b: [60, 151, 879, 749], s: 84, w: 1 },
  { k: 'ban-lien-hoan', c: 'ban', h: 'nau', n: 'Bàn trà Khoang', m: 'Gỗ sồi, mặt kính, có bánh xe', p: 7600000, d: '#c08a4d', sz: [120, 60, 40], b: [63, 368, 875, 445], s: 70, w: 1 },
  { k: 'ban-goc', c: 'ban', h: 'nau', n: 'Bàn góc Vân', m: 'Mặt gỗ óc chó, chân thép đen', p: 2900000, d: '#4f3526', sz: [45, 45, 55], b: [138, 100, 723, 800], s: 66 },
  { k: 'giuong-go', c: 'giuong', h: 'nau', n: 'Giường Mộc', m: 'Gỗ óc chó, đầu giường bọc vải', p: 18900000, d: '#5a3221', sz: [172, 212, 100], b: [60, 347, 880, 553], s: 80, w: 1 },
  { k: 'giuong-xam', c: 'giuong', h: 'xam', n: 'Giường Êm', m: 'Bọc vải xám, bệ rộng', p: 15900000, d: '#b1b2ae', sz: [180, 216, 96], b: [60, 364, 880, 451], s: 86, w: 1 },
  { k: 'ke-tivi', c: 'tu', h: 'nau', n: 'Tủ thấp Hiên', m: 'Gỗ nâu, 2 cánh, 4 ngăn kéo', p: 11900000, d: '#4c2a1f', sz: [160, 42, 72], b: [61, 303, 879, 597], s: 68, w: 1 },
  { k: 'tu-vay', c: 'tu', h: 'nau', n: 'Tủ Vảy', m: 'Gỗ xoài, cánh ghép vảy', p: 8300000, o: 9800000, d: '#8a5a3a', sz: [86, 40, 94], b: [135, 100, 730, 800], s: 68 },
  { k: 'tab', c: 'tu', h: 'nau', n: 'Tủ đầu giường Nếp', m: 'Gỗ màu óc chó, 2 ngăn kéo', p: 3400000, d: '#57301f', sz: [48, 40, 56], b: [131, 100, 738, 799], s: 62 },
  { k: 'tu-dai', c: 'tu', h: 'nau', n: 'Tủ ngăn kéo Thềm', m: 'Gỗ nâu đỏ, khung thép, 6 ngăn', p: 14200000, d: '#7a3a1c', sz: [150, 45, 86], b: [60, 328, 880, 572], s: 74, w: 1 },
  { k: 'sanh', c: 'tu', h: 'nau', n: 'Tủ thấp Sảnh', m: 'Gỗ sáng, 4 cánh, 1 kệ dưới', p: 10900000, d: '#a97c4e', sz: [140, 40, 78], scene: 's-tu-ghe-xanh', at: '0% 72%', z: [2, '10% 78%'] },
  { k: 'den-xanh', c: 'den', h: 'xanh', n: 'Đèn bàn Nấm', m: 'Kim loại sơn xanh, dây giật', p: 1890000, d: '#1f3f7e', sz: [26, 26, 48], b: [293, 100, 412, 796], s: 44 },
  { k: 'den-cau', c: 'den', h: 'den', n: 'Đèn bàn Trăng', m: 'Bóng thủy tinh', p: 1290000, d: '#1c1d1f', sz: [22, 22, 34], b: [234, 100, 531, 800], s: 46 },
  { k: 'den-dong', c: 'den', h: 'vang', t: 'Đồng', n: 'Đèn bàn Chuông', m: 'Kim loại màu đồng, 2 bóng', p: 1750000, o: 2190000, d: '#b39a5c', sz: [30, 30, 52], b: [241, 100, 517, 800], s: 50 },
  { k: 'den-tha', c: 'den', h: 'den', n: 'Đèn thả Phễu', m: 'Kim loại đen, cổ gỗ', p: 1490000, d: '#26262a', sz: [28, 28, 40], b: [213, 100, 574, 800], s: 54, hang: 1 },
  // Chỉ có trong ảnh phòng
  { k: 'banh', c: 'ghe', h: 'xanh', t: 'Xanh rêu', n: 'Ghế bành Rêu', m: 'Nhung xanh rêu, chân thép', p: 12900000, d: '#22392d', sz: [92, 88, 84], scene: 's-ghe-nhung-xanh', at: '38% 50%', z: [1.5, '30% 62%'] },
  { k: 'reu', c: 'sofa', h: 'xanh', t: 'Xanh rêu', n: 'Sofa Rêu 3 chỗ', m: 'Nhung xanh rêu, chân gỗ', p: 21900000, d: '#22392d', sz: [214, 90, 80], scene: 's-phong-khach-xanh', at: '50% 80%', z: [1.7, '35% 92%'], w: 1 },
  { k: 'thu', c: 'ghe', h: 'nau', t: 'Nâu cam', n: 'Ghế bành Thu', m: 'Da nâu cam, chân gỗ', p: 11900000, d: '#a5562b', sz: [76, 84, 86], scene: 's-goc-doc-sach', at: '30% 60%', z: [2.1, '14% 66%'] },
  { k: 'nang', c: 'sofa', h: 'nau', n: 'Sofa Nắng 3 chỗ', m: 'Da nâu, chân gỗ', p: 34900000, d: '#8b4c26', sz: [230, 94, 78], scene: 's-sofa-da-nang', at: '50% 72%', z: [1.3, '50% 72%'], w: 1 },
  { k: 'cuc', c: 'ghe', h: 'vang', n: 'Ghế ăn Cúc', m: 'Vải vàng, chân gỗ nâu', p: 3190000, d: '#b98a2c', sz: [56, 58, 80], scene: 's-phong-an-vang', at: '30% 80%', z: [2.6, '2% 84%'] },
  { k: 'ban-dai', c: 'ban', h: 'nau', n: 'Bàn ăn Dài 6 người', m: 'Mặt gỗ nâu, chân gỗ đen', p: 12400000, d: '#5b3b2b', sz: [180, 90, 75], scene: 's-phong-an-vang', at: '70% 80%', z: [1.6, '75% 76%'] },
  { k: 'chum', c: 'den', h: 'vang', t: 'Đồng', n: 'Đèn chùm Nến', m: 'Kim loại màu đồng, 6 bóng', p: 4290000, d: '#b39a5c', sz: [60, 60, 70], w: 1, scene: 's-phong-an-vang', at: '50% 0%', z: [2.8, '56% 8%'] },
  { k: 'van', c: 'giuong', h: 'nau', n: 'Giường Ván', m: 'Gỗ ghép, đầu giường cao', p: 22900000, d: '#8f5a34', sz: [176, 214, 120], scene: 's-phong-ngu-go', at: '100% 40%', z: [1.3, '100% 40%'] },
  { k: 'tab-khung', c: 'tu', h: 'nau', n: 'Tủ đầu giường Khung', m: 'Gỗ, chân thép đen, 1 ngăn', p: 3900000, d: '#96643b', sz: [50, 42, 60], scene: 's-phong-ngu-go', at: '20% 80%', z: [2.2, '10% 78%'] },
  { k: 'su', c: 'den', h: 'kem', t: 'Trắng', n: 'Đèn bàn Sứ', m: 'Thân sứ trắng, chao vải', p: 1590000, d: '#ecebe6', sz: [28, 28, 54], w: 1, scene: 's-phong-ngu-go', at: '20% 20%', z: [2.8, '22% 18%'] },
  { k: 'cu', c: 'ban', h: 'nau', n: 'Bàn làm việc Gấp', m: 'Gỗ nâu, 3 ngăn kéo', p: 9200000, d: '#5b2f1d', sz: [120, 60, 76], scene: 's-ban-lam-viec', at: '80% 80%', z: [2, '88% 84%'] },
  { k: 'manh', c: 'ghe', h: 'xam', n: 'Ghế Mảnh', m: 'Vải xám, chân thép đen', p: 2590000, d: '#a7a49c', sz: [48, 56, 86], scene: 's-ban-lam-viec', at: '10% 80%', z: [2.1, '0% 82%'] },
  { k: 'soi', c: 'khac', h: 'den', n: 'Gương Sỏi', m: 'Viền thép đen, treo tường', p: 2190000, d: '#1c1d1f', sz: [70, 3, 96], scene: 's-ban-lam-viec', at: '20% 10%', z: [2.4, '6% 10%'] },
];
const by = Object.assign(Object.create(null), Object.fromEntries(P.map(p => [p.k, p]))); // không có khóa thừa kế: mã 'constructor' trong giỏ hay đường dẫn là món lạ, không làm hỏng trang
const BEST = ['sofa-xanh', 'ghe-den', 'ban-tra-tron', 'ghe-kem', 'den-cau', 'giuong-go', 'ghe-xanh-reu', 'ghe-khung-go', 'tab', 'den-tha', 'ban-goc', 'sofa-vang'];
const TURN = { flower: 45, cookie4: 90, clover: 90, cookie6: 60, sunny: 45, cookie12: 30 }; // góc xoay khi chọn: đúng một nấc đối xứng của hình, dừng lại vẫn cân
const CATS = [ // [khóa, tên, món đại diện, rộng so với hình (%), đáy (%), màu, hình lúc nghỉ, hình khi chọn, nhãn đếm]
  ['best', 'Bán chạy', 'ghe-den', 56, 16, 'butter', 'sunny', 'flower', 'món bán chạy'],
  ['sofa', 'Sofa', 'sofa-vang', 74, 27, 'sky', 'cookie4', 'cookie6', 'mẫu sofa'],
  ['ghe', 'Ghế', 'ghe-canh', 60, 17, 'blush', 'clover', 'cookie4', 'mẫu ghế'],
  ['ban', 'Bàn', 'ban-tra-tron', 70, 25, 'leaf', 'circle', 'sunny', 'mẫu bàn'],
  ['giuong', 'Giường', 'giuong-go', 76, 26, 'sky', 'pentagon', 'cookie6', 'mẫu giường'],
  ['tu', 'Tủ', 'tu-dai', 72, 26, 'blush', 'gem', 'clover', 'mẫu tủ'],
  ['den', 'Đèn', 'den-xanh', 36, 15, 'leaf', 'flower', 'cookie12', 'mẫu đèn'],
  ['sale', 'Đang giảm', 'ghe-da-xoay', 54, 15, 'butter', 'cookie12', 'sunny', 'món đang giảm giá']];
const HUE = { __proto__: null, nau: ['#7a4a2c', 'Nâu gỗ'], xam: ['#a9aaac', 'Xám'], kem: ['#ece5d6', 'Kem'], den: ['#1c1d1f', 'Đen'], xanh: ['#3f5f8f', 'Xanh'], vang: ['#d9a021', 'Vàng cam'] };
const ROOMS = [
  ['Phòng khách', 's-goc-doc-sach', 'Ghế bành da nâu cam, sofa nhung xanh rêu và bàn góc mặt gỗ trong phòng khách trắng', '50% 60%', ['thu', 'reu', 'ban-goc']],
  ['Phòng ăn', 's-phong-an-vang', 'Bàn ăn gỗ nâu, hai ghế vải vàng và đèn chùm màu đồng cạnh cửa sổ lớn', '50% 80%', ['ban-dai', 'cuc', 'chum']],
  ['Phòng ngủ', 's-phong-ngu-go', 'Giường gỗ ghép, tủ đầu giường khung thép và đèn sứ trắng', '50% 45%', ['van', 'tab-khung', 'su']],
  ['Góc làm việc', 's-ban-lam-viec', 'Bàn làm việc gỗ, ghế vải xám và gương viền đen trước tường hồng', '50% 80%', ['cu', 'manh', 'soi']]];

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)'), NARROW = matchMedia('(width < 48rem)'); // NARROW: cùng ngưỡng với bố cục điện thoại trong CSS
const vnd = n => n.toLocaleString('vi-VN') + '\u00a0₫';
const ico = i => `<svg aria-hidden="true"><use href="#i-${i}"/></svg>`;
const pct = p => Math.round((1 - p.p / p.o) * 100);
// Báo ngắn cho trình đọc màn hình. Hộp thoại đang mở làm phần còn lại của trang bị trơ, nên phải nói ở vùng nằm trong hộp
const tell = t => { const l = $('dialog[open]:not([data-closing]) .sr[role=status]:not(#q-status)') || $('#live'); if (!l) return; l.textContent = ''; setTimeout(() => l.textContent = t, 60); };
const safe = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const focus = el => el?.focus({ preventScroll: true });
const A = typeof ANH === 'object' ? ANH : {}; // ảnh thêm và màu thật (anh-mon.js). Tệp đó không tải được thì trang vẫn chạy với ảnh gốc
const HOME = /(^|\/)(index\.html)?$/.test(location.pathname) ? '' : 'index.html'; // ở trang chủ thì đường dẫn tại chỗ, trang khác thì dẫn về trang chủ
// Sơ đồ trang (docs/so-do-trang.md): danh mục, thanh toán, hỗ trợ là trang riêng
const HELP = 'ho-tro.html', PAY = 'thanh-toan.html', ROOM = 'phong.html';
const roomUrl = i => `${ROOM}?phong=${['khach', 'an', 'ngu', 'lam-viec'][i]}`;

// Khóa trong mã ↔ chữ trên đường dẫn (docs/so-do-trang.md)
const SLUG = { all: 'tat-ca', sale: 'giam', saved: 'da-luu' }, KEY = { 'tat-ca': 'all', giam: 'sale', 'da-luu': 'saved' };
const to = c => `danh-muc.html?loai=${SLUG[c] || c}`, catUrl = to;

// Chính sách mẫu, khai báo một chỗ cho mọi trang (docs/so-do-trang.md, mục Chính sách mẫu). Thay trước khi mở bán
// coc: phần cọc trên tiền hàng; free: mức miễn phí giao; phi: phí giao và lắp nội thành dưới mức đó; ngay, xa: số ngày làm việc; chot: giờ chốt đơn (giờ Việt Nam)
// bh: tháng bảo hành cho khung gỗ và cho phần còn lại; mo: giờ mở cửa; han: ngày cuối của đợt giảm giá
const RULE = { coc: .3, free: 5e6, phi: 2e5, ngay: [2, 4], xa: [5, 8], chot: 16, tra: 7, bh: [24, 12], mo: ['9:00', '20:30'], han: '2026-12-31',
  nghi: ['1/1', '30/4', '1/5', '2/9', ...Array.from({ length: 9 }, (_, i) => `${3 + i}/2/2027`)] }; // ngày/tháng hằng năm, hoặc ngày/tháng/năm (Tết 2027). Chủ nhật luôn nghỉ
const GIO = RULE.mo.join(' đến ');
const HAN = Date.now() < Date.parse(RULE.han + 'T23:59:59+07:00') ? `Giá giảm áp dụng hết ngày ${RULE.han.split('-').slice(1).reverse().map(Number).join('/')}` : ''; // qua hạn thì rỗng, nơi dùng ẩn cả câu
const fee = goods => goods && goods < RULE.free ? RULE.phi : 0;
const split = goods => { const d = Math.round(goods * RULE.coc / 1000) * 1000; return [d, goods + fee(goods) - d]; }; // cọc trên tiền hàng, làm tròn nghìn đồng; phần trả nốt gồm cả phí giao nên hai số luôn cộng đúng thành tiền
// Ngày nhận nội thành: đếm ngày làm việc theo giờ Việt Nam (UTC+7, đọc bằng getUTC*). Đặt sau giờ chốt hoặc vào ngày nghỉ thì tính từ ngày làm việc kế tiếp
const DAY = 864e5, works = d => d.getUTCDay() > 0 && !RULE.nghi.some(n => [`${d.getUTCDate()}/${d.getUTCMonth() + 1}`, `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`].includes(n));
const arrive = (ms = Date.now()) => { let d = new Date(ms + 7 * 36e5), out = []; if (d.getUTCHours() >= RULE.chot) d = new Date(+d + DAY);
  while (!works(d)) d = new Date(+d + DAY);
  for (let i = 1; i <= RULE.ngay[1]; i++) { do d = new Date(+d + DAY); while (!works(d)); if (i === RULE.ngay[0]) out.push(d); }
  return [...out, d]; };
const THU = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'], dm = d => `${THU[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
const when = ms => arrive(ms).map(dm).join(' đến ');
const feeLine = p => p.p >= RULE.free ? 'Giao và lắp miễn phí' : `Giao và lắp ${vnd(RULE.phi)} mỗi đơn, miễn phí khi đơn từ ${vnd(RULE.free)}`;
// Chỉ nhắc bảo hành vải, da khi món có
const soft = p => /vải|nhung|bọc|đệm|nệm|(^|[\s,])da([\s,]|$)/i.test(p.m);
const care = p => p.c === 'den' ? `Bảo hành ${RULE.bh[1]} tháng` : `Bảo hành ${RULE.bh[0]} tháng cho khung và gỗ${soft(p) ? `, ${RULE.bh[1]} tháng cho vải, da và nệm` : ''}`;
const BACK = `Đổi trả trong ${RULE.tra} ngày nếu hàng lỗi hoặc không đúng mẫu`;

// Màu thật của một món: màu trong ảnh gốc, rồi các màu có ảnh riêng. Mỗi màu: [mã màu, tên, nhóm để lọc, ảnh của màu đó]
const tones = p => [[p.d, p.t || HUE[p.h][1], p.h], ...(A[p.k]?.mau || []).map(m => [m.d, m.n, m.g, m])];
const tone = (p, n) => tones(p).find(t => t[1] === n) || tones(p)[0]; // tên màu lạ (giỏ cũ, đường dẫn sai) thì về màu gốc
const toneIn = (p, h) => tones(p).find(t => t[2] === h); // món có màu thuộc nhóm h không
const keyOf = (k, n) => `${k}|${tones(by[k]).length > 1 ? tone(by[k], n)[1] : ''}`; // khóa trong giỏ: mã món và màu đã chọn, hai màu là hai dòng
const url = (k, n) => `san-pham.html?mon=${k}${n && tone(by[k], n)[3] ? '&mau=' + encodeURIComponent(n) : ''}`; // màu gốc thì không cần ghi
// Tên đọc và chữ thay ảnh: món nhiều màu thì kèm màu
const named = (p, t) => p.n + (t && tones(p).length > 1 ? `, màu ${t[1].toLowerCase()}` : '');
const alt = p => `${p.n}, ${p.m}${named(p, tones(p)[0]).slice(p.n.length)}`;
// Ảnh thêm của món, trừ ảnh phòng của ghế Khung gỗ: trong ảnh đó ghế trông xám, dễ hiểu nhầm màu
const more = p => (A[p.k]?.anh || []).filter(a => !(p.k === 'ghe-khung-go' && a.t === 'p'));

// Ảnh nhiều cỡ: trình duyệt chọn theo bề rộng hiển thị thật (sizes). img/mon (đã tách nền): 320, 640, 1000; ảnh phòng s-*: 1000, 1600, 2400
const SZ = { hero: '(max-width: 639px) 85vw, (max-width: 1023px) 448px, 38vw', tile: '(max-width: 767px) 46vw, 23vw', wide: '(max-width: 767px) 93vw, 31vw', qv: '(max-width: 767px) 90vw, 520px' };
const pset = (k, sizes) => `src="${MON}${k}-640.webp" srcset="${MON}${k}-320.webp 320w, ${MON}${k}-640.webp 640w, ${MON}${k}.webp 1000w" sizes="${sizes}"`;
const sset = (s, sizes) => `src="${IMG}${s}-m.webp" srcset="${IMG}${s}-m.webp 1000w, ${IMG}${s}-1600.webp 1600w, ${IMG}${s}.webp 2400w" sizes="${sizes}"`;
// Đặt món đồ theo khung thật của nó, để mọi món cùng đứng trên một đường nền.
// kind: '' ảnh món đã tách nền, 'c' ảnh tách nền 720px, 'fig' ảnh tách nền cỡ nhỏ cho hình loại, 'w' ảnh tách nền còn bóng (img/w-*, chỉ có cho món ô rộng)
const cut = (p, style, alt = '', kind = '', sizes = SZ.tile) => { const [x, y, w, h] = p.b, px = kind === 'c' || kind === 'fig' ? 720 : 1000,
  src = kind === 'w' ? `src="img/w-${p.k}-640.webp" srcset="img/w-${p.k}-640.webp 640w, img/w-${p.k}.webp 1000w" sizes="${sizes}"`
    : kind === 'fig' ? `src="img/c-${p.k}-240.webp" srcset="img/c-${p.k}-240.webp 240w, img/c-${p.k}-400.webp 400w, ${IMG}c-${p.k}.webp 720w" sizes="${sizes}"`
    : kind === 'c' ? `src="${IMG}c-${p.k}.webp"` : pset(p.k, sizes);
  return `<span class="cut" style="aspect-ratio:${w}/${h};--ar:${(w / h).toFixed(3)};${style}"><img ${src} alt="${alt}" width="${px}" height="${px}" loading="lazy" style="width:${1e5 / w}%;left:${-x / w * 100}%;top:${-y / h * 100}%"></span>`; };
const scene = (p, cls, sizes) => `<img class="${cls}" ${sset(p.scene, sizes)} alt="${alt(p)}" width="1000" height="1000" loading="lazy" style="object-position:${p.at}">`;
// Món chỉ có trong ảnh phòng: ảnh đã cắt sẵn vào đúng món (img/t-*)
const crop = (p, sizes, alt = '') => `<img class="room" src="img/t-${p.k}-640.webp" srcset="img/t-${p.k}-240.webp 240w, img/t-${p.k}-640.webp 640w" sizes="${sizes}" alt="${alt}" width="640" height="640" loading="lazy">`;
// Ảnh thêm (img/sp): hai cỡ theo cạnh dài, tùy loại ảnh. g, m: ảnh tách nền cắt sát món, nằm ở img/mon; p, c: ảnh chụp; v: mẫu chất liệu
const sp = (a, sizes, n = 'gm'.includes(a.t) ? [560, 1200] : a.t === 'v' ? [480, 1000] : [800, 1600], r = Math.max(a.w, a.h), d = 'gm'.includes(a.t) ? MON : 'img/sp/') =>
  `src="${d}${a.f}-${n[0]}.webp" srcset="${n.map(x => `${d}${a.f}-${x}.webp ${Math.round(a.w * x / r)}w`).join(', ')}" sizes="${sizes}" width="${a.w}" height="${a.h}"`;
// Ảnh tách nền cắt sát món: đứng cùng chỗ, cùng cách với ảnh gốc
const tight = (a, style, alt, sizes) => `<span class="cut" style="aspect-ratio:${a.w}/${a.h};--ar:${(a.w / a.h).toFixed(3)};${style}"><img ${sp(a, sizes)} alt="${alt}" loading="lazy" style="width:100%;left:0;top:0"></span>`;
const photo = (a, sizes, alt) => `<img class="room" ${sp(a, sizes)} alt="${alt}" loading="lazy">`;
// Đổi ảnh: ảnh cũ đứng yên đến khi ảnh mới giải mã xong rồi mới thay, không có lúc nào trống. Bấm liền hai lần thì lần sau cùng thắng
// Chờ quá 400 ms thì đặt dấu quay lên ảnh cũ. Trả về: true đổi được, false ảnh hỏng, null đã có lần đổi sau
const SPIN = '<span class="spinner" aria-hidden="true"></span>';
const swap = (box, html) => { const tmp = document.createElement('div'), id = box.turn = (box.turn || 0) + 1; tmp.innerHTML = html; const i = $('img', tmp); i.loading = 'eager';
  const slow = setTimeout(() => id === box.turn && box.clientWidth > 120 && !$('.spinner', box) && box.insertAdjacentHTML('beforeend', SPIN), 400); // ô ảnh nhỏ thì thôi, một dấu quay ở ảnh chính là đủ
  return i.decode().catch(() => {}).then(() => { clearTimeout(slow); if (id !== box.turn) return null;
    const good = i.naturalWidth > 0; box.replaceChildren(...tmp.childNodes); box.classList.toggle('no-img', !good); return good; }); };
// Nút đang chờ: vẫn giữ focus và bề rộng, bấm thêm không ăn (chặn ở dưới). Có icon thì dấu chờ thay đúng chỗ icon, không có thì đứng trước chữ
const busy = (btn, on) => { if (on === (btn.ariaDisabled === 'true')) return;
  if (on) { btn.style.width = btn.getBoundingClientRect().width + 'px'; btn.setAttribute('aria-disabled', 'true'); const i = !btn.matches('.two') && $('svg', btn); if (i) i.insertAdjacentHTML('afterend', SPIN); else btn.insertAdjacentHTML('afterbegin', SPIN); }
  else { btn.style.width = ''; btn.removeAttribute('aria-disabled'); $('.spinner', btn)?.remove(); } };
document.addEventListener('click', e => { if (e.target.closest('[aria-disabled=true]')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// Ảnh hỏng: khung ghi "Chưa tải được ảnh" thay cho mẩu alt bị cắt; ảnh về được thì gỡ
const noImg = (i, bad) => i.matches?.('img') && i.closest('.tile, .pic, .sp-pic, .sp-ph, .panel, .thumb, .lead-photo, .room-cell, .fig, .th, .sp-tones button')?.classList.toggle('no-img', bad);
document.addEventListener('error', e => noImg(e.target, true), true);
document.addEventListener('load', e => noImg(e.target, false), true);
$$('img').forEach(i => i.complete && i.currentSrc && !i.naturalWidth && noImg(i, true)); // ảnh viết sẵn trong HTML có thể đã hỏng trước khi tệp này chạy
// t: màu đang chọn hoặc đang lọc; nút xem nhanh, nút thêm, nút lưu mang theo màu đó
const pick = t => t ? ` data-pick="${t[1]}"` : '';
const thumb = (p, t) => `<button class="thumb${p.scene ? ' full' : ''}" data-qv="${p.k}"${pick(t)} aria-label="Xem nhanh ${p.n}">${p.scene ? crop(p, '72px') : t?.[3] ? `<img ${sp(t[3], '72px')} alt="" loading="lazy">` : `<img src="${MON}${p.k}-320.webp" alt="" width="320" height="320" loading="lazy">`}</button>`;
const price = p => `<p class="price">${p.o ? `<ins>${vnd(p.p)}</ins> <s><span class="sr">Giá cũ </span>${vnd(p.o)}</s>` : vnd(p.p)}</p>`;
// Giường: chưa gồm nệm (chính sách mẫu). Cỡ nệm hợp với khung suy từ bề rộng và chiều dài của món
const note = p => p.c === 'giuong' ? '. Chưa gồm nệm' : '';
const bed = p => p.c === 'giuong' ? `Chưa gồm nệm. Hợp nệm ${[180, 160, 140, 120, 100].find(w => w <= p.sz[0] - 8)} × ${p.sz[1] >= 205 ? 200 : 190} cm` : '';
const dim = p => `Rộng ${p.sz[0]} × sâu ${p.sz[1]} × cao ${p.sz[2]} cm`;
const info = (p, mat = p.m + note(p), t) => `<h3><a href="${url(p.k, t?.[1])}">${p.n}</a></h3><p class="mat">${mat}</p>${p.dim ? `<p class="mat">${dim(p)}</p>` : ''}${price(p)}${p.times ? `<p class="mat times">${p.times}</p>` : ''}`; // p.dim: mục Đã lưu ghi kích thước để so hai món; p.times: dòng giỏ có từ hai món
const dots = p => tones(p).length > 1 ? `<span class="dots">${tones(p).map(([c]) => `<i style="background:${c}"></i>`).join('')}<span class="sr">Có ${tones(p).length} màu</span></span>` : '';
const see = (p, t) => `<button class="see" data-qv="${p.k}"${pick(t)} aria-label="Xem nhanh ${p.n}"></button>`;
const off = p => p.o ? `<b class="off">−${pct(p)}%</b>` : '';
// Nút cộng: trong lưới và các hàng thì nền nhạt (q), chỉ xanh khi rê, nhấn, đã thêm; ở ô mở đầu thì xanh sẵn
const addBtn = (p, text, t, loud) => `<button class="add${loud ? '' : ' q'}" data-add="${p.k}"${pick(t)} aria-label="Thêm vào giỏ: ${p.n}">${ico('plus')}${ico('check')}${text ? '<span>Thêm vào giỏ</span>' : ''}</button>`;
const buyBtn = (p, t) => `<button class="btn buy big two" data-add="${p.k}"${pick(t)} aria-label="Thêm vào giỏ: ${p.n}"><span>Thêm vào giỏ</span><span>${ico('check')}Đã thêm</span></button>`;

// Giỏ và món đã lưu còn nguyên khi tải lại trang. Trình duyệt chặn lưu trữ hoặc dữ liệu hỏng thì trang vẫn chạy, chỉ không nhớ
let stored = true; // false: trình duyệt chặn lưu trữ, thông báo thêm món phải nói giỏ sẽ mất
const keep = (k, v) => { try { localStorage[k] = JSON.stringify(v); stored = true; } catch { stored = false; } }, kept = (k, ok) => { try { return JSON.parse(localStorage[k]).filter(ok); } catch { return []; } };
// Đã lưu: mã món → màu lúc lưu (rỗng là màu gốc). Giỏ: màu không còn bán thì về màu gốc, hai dòng thành trùng thì cộng lại
const own = (k, n) => n && tone(by[k], n)[3] ? n : '';
const liked = new Map();
const loadLiked = () => { liked.clear(); kept('klLiked', s => typeof s === 'string' && by[s.split('|')[0]]).forEach(s => { const [k, n] = s.split('|'); liked.set(k, own(k, n)); }); };
loadLiked();
// Nút tim có màu (đang xem đúng một màu) thì đậm khi lưu đúng màu đó; nút không có màu thì đậm khi món đã lưu, màu nào cũng được
const isLiked = (k, n) => liked.has(k) && (n === undefined || liked.get(k) === own(k, n));
const showLiked = (r = document) => $$('[data-like]', r).forEach(b => b.setAttribute('aria-pressed', isLiked(b.dataset.like, b.dataset.pick)));
// Vẽ lại mọi nút tim và số đếm rồi báo cho trang: addEventListener('liked', …)
const drawLiked = () => { showLiked(); $$('[data-liked-n]').forEach(b => { b.textContent = liked.size; b.hidden = !liked.size; });
  $('.like-btn')?.setAttribute('aria-label', `Đã lưu, ${liked.size} món`); dispatchEvent(new Event('liked')); };
const saveLiked = () => { keep('klLiked', [...liked].map(([k, n]) => n ? `${k}|${n}` : k)); drawLiked(); };
const cart = new Map(), MAX = 99, clamp = q => Math.min(MAX, Math.max(0, Math.floor(+q) || 0)); // chữ hay NaN thành 0
const loadCart = () => { cart.clear(); kept('klCart', x => Array.isArray(x) && typeof x[0] === 'string' && by[x[0].split('|')[0]] && clamp(x[1])).forEach(([key, q]) => { const k = keyOf(...key.split('|')); cart.set(k, clamp((cart.get(k) || 0) + clamp(q))); }); };
loadCart();
// Giỏ hay món đã lưu đổi ở thẻ khác, hoặc bấm Back về trang còn nằm trong bộ nhớ: đọc lại, để thẻ cũ không ghi đè mất món. Khóa null: thẻ kia xóa hết
const reload = k => { if (!k || k === 'klCart') { loadCart(); drawCart(); } if (!k || k === 'klLiked') { loadLiked(); drawLiked(); } };
addEventListener('storage', e => reload(e.key));
addEventListener('pageshow', e => e.persisted && reload());

const TINT = Object.fromEntries(CATS.map(c => [c[0], c[5]])); // ô rộng trong lưới mang màu của loại, ô hẹp để xám
const card = (p, t) => { const m = t?.[3]; // t: màu cần hiện (đang lọc, hoặc màu lúc lưu). Màu có ảnh riêng thì ô đổi sang ảnh màu đó
  return `<article class="card${p.w ? ' wide' : ''}">
  <div class="tile${p.scene ? ' is-photo' : ''}${p.hang ? ' hang' : ''}"${p.w ? ` style="--bg:var(--${TINT[p.c]})"` : ''}>
    ${p.scene ? p.w ? scene(p, 'room', SZ.wide) : crop(p, SZ.tile, alt(p)) : m ? tight(m, `--s:${p.s}`, `${p.n}, màu ${t[1].toLowerCase()}`, p.w ? SZ.wide : SZ.tile) : cut(p, `--s:${p.s}`, alt(p), p.w ? 'w' : p.a ? 'c' : '', p.w ? SZ.wide : SZ.tile)}
    ${see(p, t)}${off(p)}${m ? `<span class="dots has"><i style="background:${t[0]}"></i>${t[1]}</span>` : dots(p)}
    <button class="like" data-like="${p.k}"${pick(t)} aria-pressed="${isLiked(p.k, t?.[1])}" aria-label="Lưu ${p.n}">${ico('heart')}</button>
  </div>${info(p, undefined, t)}${addBtn(p, !p.slim, t)}</article>`; };
const row = (p, end, mat, t) => `<li>${thumb(p, t)}<div>${info(p, mat, t)}</div>${end}</li>`;
const empty = (icon, text, more = '') => `<span class="blob">${ico(icon)}</span><p>${text}</p>${more}`;

// Khối "Trước khi bạn đặt", một nguồn cho mọi trang: trả về trọn <section>. Bản đầy đủ nằm ở trang hỗ trợ
const facts = () => `<section id="truoc-khi-dat" aria-labelledby="h-facts"><div class="facts-say"><h2 id="h-facts">Trước khi bạn đặt</h2><p>Còn điều gì chưa rõ, nhắn Zalo. Nhân viên trả lời từ ${GIO}.</p><a class="btn line" href="${ZALO}" target="_blank" rel="noopener">${ico('chat')}Nhắn Zalo</a></div><ul class="helps">${[
  ['giao-hang', 'truck', 'sunny', 'butter-2', `Giao trong ${RULE.ngay.join('\u00a0đến\u00a0')}\u00a0ngày làm việc`, `Nội thành Hà Nội, TP.HCM. Thợ lắp xong mới về. Miễn phí cho đơn từ ${vnd(RULE.free)}`],
  ['bao-hanh', 'shield', 'gem', 'leaf-2', `Bảo hành ${RULE.bh[0]}\u00a0tháng khung và gỗ`, `Vải, da, nệm và đèn ${RULE.bh[1]}\u00a0tháng. ${BACK}`],
  ['hoi-dap', 'card', 'clover', 'blush-2', `Cọc ${RULE.coc * 100}% khi đặt`, 'Phần còn lại trả khi nhận hàng. Hủy trước khi hàng rời kho thì hoàn đủ số tiền đã trả'],
  ['showroom', 'pin', 'cookie4', 'sky-2', 'Ngồi thử ở showroom', `Hà Nội và TP.HCM, mở ${GIO}, cả cuối tuần`],
].map(([id, ic, s, c, t, d], i) => `<li><a href="${HELP}#${id}"><span class="badge" style="--s:var(--s-${s});--c:var(--${c});--i:${i}">${ico(ic)}</span><b>${t}</b><span>${d}</span>${ico('go')}</a></li>`).join('')}</ul></section>`;

// Hộp thoại dùng chung cho mọi trang, một nguồn: giỏ, menu, tìm kiếm, xem nhanh
document.body.insertAdjacentHTML('beforeend', `<dialog id="cart" class="drawer right" closedby="any" aria-labelledby="h-cart">
  <div class="d-head"><h2 id="h-cart" tabindex="-1" autofocus>Giỏ hàng</h2><button class="icon" data-close aria-label="Đóng giỏ hàng">${ico('x')}</button></div>
  <p class="sr" role="status" id="cart-live"></p>
  <div class="tien-do" id="cart-free" hidden><p></p><i aria-hidden="true"></i></div>
  <ul class="rows" id="cart-list"></ul>
  <div class="d-foot" id="cart-foot"></div>
  <p role="status" id="order-msg"></p>
</dialog>
<dialog id="menu" class="drawer left" closedby="any" aria-label="Menu">
  <div class="d-head"><span class="logo" role="img" aria-label="Khánh Linh" tabindex="-1" autofocus>Khánh L<span class="i">i</span>nh</span><button class="icon" data-close aria-label="Đóng menu">${ico('x')}</button></div>
  <nav class="menu-list" aria-label="Danh mục"></nav>
  <div class="menu-sub"><a href="danh-muc.html">Tất cả sản phẩm</a><a href="${to('saved')}">Đã lưu <b data-liked-n hidden></b></a><a href="${ROOM}">Mua theo phòng</a><a href="#tai-khoan">Đơn hàng và liên hệ</a>
    <nav class="menu-help" aria-labelledby="h-help"><p class="mat" id="h-help">Hỗ trợ</p><a href="${HELP}#giao-hang">Giao hàng</a><a href="${HELP}#bao-hanh">Bảo hành</a><a href="${HELP}#doi-tra">Đổi trả</a><a href="${HELP}#hoi-dap">Hỏi đáp</a><a href="${HELP}#showroom">Showroom</a></nav>
    <a class="btn line" href="${ZALO}" target="_blank" rel="noopener">Nhắn Zalo</a></div>
</dialog>
<dialog id="search" class="sheet" closedby="any" aria-label="Tìm kiếm sản phẩm">
  <form class="search-form" method="dialog">${ico('search')}
    <input type="search" id="q" placeholder="Ghế dưới 5 triệu" aria-label="Tìm kiếm sản phẩm" autocomplete="off">
    <button class="icon" type="button" data-close aria-label="Đóng tìm kiếm">${ico('x')}</button></form>
  <p id="q-status" role="status"></p>
  <p id="q-msg" role="status"></p>
  <ul class="rows" id="q-list"></ul>
  <div class="q-all" id="q-all"></div>
  <div class="empty" id="q-empty" hidden></div>
</dialog>
<dialog id="qv" class="qv" closedby="any" aria-labelledby="qv-name"></dialog>`);
const head = $('.head');
const fig = ([, , img, w, up], sizes) => `<span class="fig"><i class="shape"></i>${cut(by[img], `width:${w}%;bottom:${up}%`, '', 'fig', sizes)}</span>`;
const vars = ([, , , , , bg, s0, s1]) => `style="--bg:var(--${bg}-2);--on:var(--${bg}-3);--s0:var(--s-${s0});--s1:var(--s-${s1});--r:${TURN[s1]}deg"`;
// Bảng danh mục dưới nút Sản phẩm: popover của trình duyệt lo Esc, bấm ra ngoài và trả focus. "Đang giảm" đã có mục riêng nên không lặp lại
$('.prod')?.insertAdjacentHTML('afterend', `<div id="hang" popover>${CATS.filter(c => c[0] !== 'sale').map(c => `<a href="${to(c[0])}" ${vars(c)}>${fig(c, '112px')}${c[1]}</a>`).join('')}<a href="danh-muc.html" style="--bg:var(--muted);--on:var(--accent);--s0:var(--s-circle);--s1:var(--s-cookie12);--r:0deg"><span class="fig"><i class="shape"></i><b>${P.length}</b></span>Tất cả</a></div>`);
const hang = $('#hang'), under = () => hang.style.top = $('.head').getBoundingClientRect().bottom + 8 + 'px';
hang?.addEventListener('beforetoggle', e => { under(); e.newState === 'open' ? addEventListener('scroll', under, { passive: true }) : removeEventListener('scroll', under); });
hang?.addEventListener('focusout', e => e.relatedTarget && !hang.contains(e.relatedTarget) && e.relatedTarget !== $('.prod') && hang.hidePopover()); // Tab ra ngoài thì đóng, không che chỗ đang focus
hang?.addEventListener('click', e => e.target.closest('a') && hang.hidePopover()); // ở trang danh mục, đổi loại không tải lại trang
$('.menu-list').innerHTML = CATS.map(c => `<a href="${to(c[0])}" data-cat="${c[0]}" ${vars(c)}>${fig(c, '42px')}${c[1]}</a>`).join('');
drawLiked();
// Chữ chính sách trong đầu trang, chân trang: số có sẵn trong HTML để trang đọc được khi không có JavaScript, ở đây viết lại từ RULE
const SAY = { free: vnd(RULE.free), trieu: `${RULE.free / 1e6}\u00a0triệu`, gio: GIO };
$$('[data-rule]').forEach(e => e.textContent = SAY[e.dataset.rule]);

// Giỏ hàng. Khóa mỗi dòng là "mã món|màu"
const count = () => [...cart.values()].reduce((a, b) => a + b, 0), sum = () => [...cart].reduce((a, [k, q]) => a + by[k.split('|')[0]].p * q, 0);
const nameOf = key => { const [k, n] = key.split('|'); return named(by[k], n && tone(by[k], n)); };
let gone = null; // dòng vừa bỏ: { key, q, at }, còn hoàn tác được tới khi khách làm việc khác trong giỏ hoặc đóng giỏ
const sig = e => e.id + JSON.stringify(e.dataset) + (e.href || ''); // nhận ra cùng một nút sau khi vẽ lại
const drawCart = () => {
  const n = count(), goods = sum(), f = fee(goods), [dep, rest] = split(goods), c = $('.cart-btn .count'), act = document.activeElement, was = act?.closest('#cart-list, #cart-foot') && sig(act);
  keep('klCart', [...cart]); $('#order-msg').textContent = ''; // câu đã chép là của giỏ cũ
  if (c) { c.hidden = !n; c.textContent = n; $('.cart-btn').setAttribute('aria-label', `Giỏ hàng, ${n} món`); }
  const list = [...cart].map(([key, q]) => { const [k, n] = key.split('|'), p = by[k], t = n && tone(p, n), nm = named(p, t);
    return row(q > 1 ? { ...p, p: p.p * q, o: 0, times: `${q} × ${vnd(p.p)}${q < MAX ? '' : `. Tối đa ${MAX} món mỗi loại`}` } : p, `<div class="qty"><button data-q="${key}" data-by="-1" aria-label="${q > 1 ? `Bớt một ${nm}` : `Bỏ ${nm} ra khỏi giỏ`}">−</button><span>${q}</span><button data-q="${key}" data-by="1" aria-label="Thêm một ${nm}${q < MAX ? '' : `, đã đủ ${MAX}`}"${q < MAX ? '' : ' aria-disabled="true"'}>+</button><button class="del" data-del="${key}" aria-label="Bỏ ra: ${nm}">Bỏ ra</button></div>`,
      t ? `<i class="sw" style="background:${t[0]}"></i>Màu ${n.toLowerCase()}` : p.m, t); });
  if (gone && cart.has(gone.key)) gone = null;
  if (gone) list.splice(gone.at, 0, `<li class="undo"><p>Đã bỏ ${nameOf(gone.key)}</p><button class="link" data-undo>Hoàn tác</button></li>`);
  $('#cart-list').innerHTML = list.join('');
  // Còn bao nhiêu thì được miễn phí giao. Khung nằm ngoài #cart-foot, không bị vẽ lại, nên thanh chạy tiếp từ mức cũ
  const free = $('#cart-free'); free.hidden = !n; free.classList.toggle('full', !f); free.style.setProperty('--p', Math.min(100, goods / RULE.free * 100) + '%');
  free.firstElementChild.innerHTML = f ? `Mua thêm <b>${vnd(RULE.free - goods)}</b> để được miễn phí giao và lắp` : `${ico('check')}Đơn này được miễn phí giao và lắp`;
  // Tiền hàng, phí giao, thành tiền: cùng số với dòng đầu trang, mục Trước khi bạn đặt và trang sản phẩm (RULE)
  $('#cart-foot').innerHTML = n ? `${stored ? '' : '<p class="mat">Trình duyệt đang chặn lưu trữ. Giỏ sẽ mất khi đóng trang.</p>'}<dl class="sums"><div><dt>Tiền hàng, ${n} món</dt><dd>${vnd(goods)}</dd></div><div><dt>Giao và lắp nội thành</dt><dd>${f ? vnd(f) : 'Miễn phí'}</dd></div><div class="total"><dt>Thành tiền</dt><dd>${vnd(goods + f)}</dd></div></dl>
    <p class="dep">Cọc ${RULE.coc * 100}% tiền hàng: <b>${vnd(dep)}</b>, trả nốt <b>${vnd(rest)}</b> khi nhận.</p><p class="mat">Ngoài nội thành Hà Nội, TP.HCM: báo phí trước khi giao.</p><a class="btn buy big" id="order" href="${PAY}">Đặt hàng</a><a class="btn line" href="${ZALO}" target="_blank" rel="noopener" data-ask="cart" data-msg="#order-msg">${ico('chat')}Hỏi về đơn này qua Zalo</a>`
    : `<div class="empty">${empty('bag', 'Giỏ đang trống. Món bạn thêm sẽ nằm ở đây.', $('#grid') ? '<button class="btn ink" data-close>Xem sản phẩm</button>' : `<a class="btn ink" href="${catUrl('tat-ca')}">Xem sản phẩm</a>`)}</div>`;
  if (was) focus($$('#cart-list button, #cart-list a, #cart-foot a, #cart-foot button').find(e => sig(e) === was) || $('#cart [data-close]')); // vẽ lại thì nút cũ mất: đưa focus về đúng nút đó
};
drawCart();
const remove = key => { gone = { key, q: cart.get(key), at: [...cart.keys()].indexOf(key) }; cart.delete(key); drawCart(); tell(`Đã bỏ ${nameOf(key)}`); focus($('[data-undo]')); };
$('#cart').addEventListener('close', () => { if (gone) { gone = null; drawCart(); } });
// Thông báo: 6 giây, đang rê hoặc đang có focus thì không đếm. Ẩn lúc focus còn bên trong thì đưa focus về nút giỏ, không để rơi về đầu trang
let timer;
const quiet = () => { const t = $('#toast'); if (!t) return; clearTimeout(timer); if (t.contains(document.activeElement)) focus($('.cart-btn')); t.classList.remove('on'); };
const rest = () => { clearTimeout(timer); timer = setTimeout(() => $('#toast').contains(document.activeElement) || quiet(), 6000); };
// Dải vuốt ngang: món ló một mẩu thì trình duyệt coi là đã thấy, không tự cuộn tới khi đi bằng Tab
document.addEventListener('focusin', e => { const t = e.target, box = t.matches(':focus-visible') && t.closest('.strip, .sale-cards, .loai, .muc, .sp-views, .sp-tones > div'); if (!box) return;
  const a = t.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.left < b.left - 2 || a.right > Math.min(b.right, innerWidth) + 2) t.scrollIntoView({ block: 'nearest', inline: 'start' }); });
['pointerenter', 'focusin'].forEach(e => $('#toast')?.addEventListener(e, () => clearTimeout(timer)));
['pointerleave', 'focusout'].forEach(e => $('#toast')?.addEventListener(e, rest));
const say = text => { const t = $('#toast'); if (!t) return;
  t.classList.add('on'); // hiện khung trước rồi mới ghi chữ: khung còn ẩn thì trình đọc bỏ qua
  t.innerHTML = `<span class="tick">${ico('check')}</span><span>${text}</span>${$('dialog[open]') ? '' : '<button data-open="cart">Xem giỏ</button>'}`; rest(); };
const added = (keys, btn) => { const full = keys.every(k => cart.get(k) >= MAX);
  gone = null; keys.forEach(k => cart.set(k, clamp((cart.get(k) || 0) + 1))); drawCart();
  if (!full) { const c = $('.cart-btn .count'); if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    btn.classList.add('done'); clearTimeout(btn.t); btn.t = setTimeout(() => btn.classList.remove('done'), 1400); }
  const text = (full ? `Giỏ đã có ${MAX} ${nameOf(keys[0])}, là mức tối đa` : `Đã thêm ${keys.length > 1 ? keys.length + ' món' : nameOf(keys[0])}`) + (stored ? '' : '. Giỏ sẽ mất khi đóng trang');
  const m = $('#search').open ? $('#q-msg') : $('#qv').open && $('#qv-msg'); // hộp thoại đang mở che mất thông báo nổi: nói trong hộp, kèm số món vì ở đó không thấy nút giỏ
  m ? m.innerHTML = `<span>${m.id === 'q-msg' && !full && stored ? text.replace(/^(\S+ \S+)(.*)$/, '$1<span class="sr">$2</span>') : text}. Giỏ có ${count()} món.</span> <button class="link" data-open="cart">Xem giỏ</button>` : say(text); m && m.scrollIntoView({ block: 'nearest' }); // trong tìm kiếm chỉ hiện câu ngắn cho vừa một dòng, tên món vẫn được đọc lên
};

// Tìm kiếm, không cần gõ dấu
const plain = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '');
const cutUp = s => s.split(/[^\p{L}\p{N}]+/u).filter(Boolean), words = s => cutUp(plain(s)), low = s => s.toLowerCase().normalize('NFC');
// Lời khách hay gõ đổi sang từ có trong tên món
const SYN = [['so pha', 'sofa'], ['sopha', 'sofa'], ['sa long', 'sofa'], ['salon', 'sofa'], ['ke ti vi', 'tu thap'], ['ke tivi', 'tu thap'], ['tu ti vi', 'tu thap'], ['tu tivi', 'tu thap'], ['giuong ngu', 'giuong'], ['den ngu', 'den ban'], ['ban nuoc', 'ban tra'], ['ban sofa', 'ban tra'], ['tu quan ao', 'tu'], ['guong soi', 'guong']];
const UNIT = { trieu: 1e6, tr: 1e6, k: 1e3, nghin: 1e3, ngan: 1e3 };
const amount = (n, u) => parseFloat(n.replace(',', '.')) * UNIT[u];
// "dưới 3 triệu", "trên 20 triệu", "từ 5 đến 10tr": giá sàn, giá trần, tính cả món đúng bằng mức đó. "khuyến mãi": món đang giảm. Tên phòng ("phòng ngủ") ra các món của phòng đó.
// Khớp trọn từ trước ("ghe" không ra "ghép", "Nghệ"), không có mới khớp phần đầu từ; tên khớp xếp trước chất liệu và màu. Có giá thì xếp giá thấp trước.
// Gõ có dấu thì chữ có dấu được ưu tiên ("đèn" không ra đồ màu đen); không món nào khớp dấu thì giữ kết quả không dấu
const find = q => { let lo = 0, hi = Infinity, t = plain(low(q).replace(/tủ(?=\s*\d)/g, 'tủ,')) // "tủ 2 đến 5 triệu": tủ là món, không phải chữ "từ"
    .replace(/(?:\btu\s*)?\b(\d+(?:[.,]\d+)?)\s*(trieu|tr|k|nghin|ngan)?\s*(?:den|-)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|k|nghin|ngan)(?![a-z])/, (_, a, v, b, u) => { lo = amount(a, v || u); hi = amount(b, u); return ' '; })
    .replace(/\b(duoi|khong qua|toi da|tren|hon|toi thieu|tu)\s*(\d+(?:[.,]\d+)?)\s*(trieu|tr|k|nghin|ngan)(?![a-z])/g, (_, w, n, u) => { /^(du|kh|toi da)/.test(w) ? hi = amount(n, u) : lo = amount(n, u); return ' '; });
  let sale = false; t = t.replace(/\b(khuyen mai|(dang )?giam( gia)?|sale)\b/, () => { sale = true; return ' '; });
  SYN.forEach(([from, to]) => t = t.replace(from, to));
  const rm = ROOMS.find(r => t.includes(plain(r[0]).replace('goc ', ''))); if (rm) t = t.replace(plain(rm[0]), ' ').replace(plain(rm[0]).replace('goc ', ''), ' ');
  const ws = words(t), priced = lo > 0 || hi < Infinity; if (!ws.length && !rm && !priced && !sale) return []; // chỉ có dấu câu
  const text = p => `${p.n} ${p.m} ${tones(p).map(t => t[1]).join(' ')}`, pool = (rm ? rm[4].map(k => by[k]) : P).filter(p => p.p >= lo && p.p <= hi && (!sale || p.o)),
    ok = (s, f) => ws.every(w => words(s).some(x => f(x, w))), hit = f => pool.filter(p => ok(text(p), f)).sort((a, b) => ok(b.n, f) - ok(a.n, f));
  let r = hit((x, w) => x === w); if (!r.length) r = hit((x, w) => x.startsWith(w));
  cutUp(low(q)).filter(w => plain(w) !== w && ws.includes(plain(w))).forEach(w => { const same = r.filter(p => cutUp(low(text(p))).some(x => x.startsWith(w))); if (same.length) r = same; });
  return priced ? r.sort((a, b) => a.p - b.p) : r; };
const TOP = 6; // hộp tìm hiện sáu món đầu; nhiều hơn thì có liên kết sang trang kết quả, nơi lọc và xếp được
const search = () => { const q = $('#q').value.trim(), r = q ? find(q) : BEST.slice(0, 4).map(k => by[k]);
  $('#q-status').textContent = !q ? 'Đang bán chạy' : r.length ? `${r.length} món khớp “${q}”` : `Không có món nào khớp “${q}”`; $('#q-status').classList.toggle('sr', !!q && !r.length); // không có kết quả: dòng này chỉ để đọc lên, câu nhìn thấy nằm ở khối dưới
  $('#q-msg').textContent = ''; $('#q-list').innerHTML = r.slice(0, TOP).map(p => row(p, addBtn(p))).join('');
  $('#q-all').innerHTML = q && r.length > TOP ? `<a class="btn line" href="danh-muc.html?tim=${encodeURIComponent(q)}">Xem tất cả ${r.length} món</a>` : '';
  $('#q-empty').hidden = r.length > 0;
  $('#q-empty').innerHTML = r.length ? '' : empty('search', `Không có món nào khớp “${safe(q)}”. Thử một trong các từ này:`, `<div class="says">${['sofa', 'bàn ăn', 'ghế', 'đèn', 'tủ'].map(s => `<button class="chip" data-say="${s}">${s}</button>`).join('')}</div>`); };
$('#q').oninput = search;
$('.search-form').onsubmit = e => { e.preventDefault(); if (matchMedia('(pointer: coarse)').matches) $('#q').blur(); }; // Enter: giữ kết quả, chỉ hạ bàn phím ảo; máy tính thì con trỏ ở lại ô

// Xem nhanh
const qv = $('#qv');
const SQ = '(max-width: 767px) 100vw, 550px';
// Ảnh chính theo màu đang chọn, rồi một ảnh trong phòng và một ảnh cận nếu có. Món chỉ có ảnh phòng: cả phòng, rồi phóng vào món
const main = (p, t, style, sizes) => t[3] ? tight(t[3], style, `${p.n}, màu ${t[1].toLowerCase()}`, sizes) : cut(p, style, alt(p), p.a ? 'c' : '', sizes);
const shots = (p, t) => { const a = more(p);
  return p.scene ? [['Cả phòng', scene(p, 'room', SQ)], ['Cận cảnh', scene(p, 'room', SQ).replace('style="', `style="scale:${p.z[0]};transform-origin:${p.z[1]};`)], ['Chất liệu', scene(p, 'room', SQ).replace('style="', `style="scale:${p.z[0] * 1.9};transform-origin:${p.z[1]};`)]]
    : [['Toàn bộ', main(p, t, `--w:${Math.min(p.s + 8, 88)}cqw`, SZ.qv)], ...[a.find(x => x.t === 'p'), a.find(x => x.t === 'c') || a.find(x => x.t === 'v')].filter(Boolean).map(x => [x.n, photo(x, SQ, `${p.n}: ${x.n.toLowerCase()}`)])]; };
const mini = h => h.replace(/ alt="[^"]*"/, ' alt=""').replace(/sizes="[^"]*"/, 'sizes="52px"');
// Ảnh phòng và ảnh cận chỉ chụp màu gốc: nói rõ. Màu nào cũng có một câu, để đổi màu không đẩy bố cục
const toneNote = (p, t) => { const base = tones(p)[0][1].toLowerCase(); return p.scene || !more(p).length ? '' : t[3] ? `Màu này có một ảnh. Ảnh còn lại chụp màu ${base}.` : `Các ảnh chụp màu ${base}.`; };
const toneLine = (p, t) => `<b>${t[1]}</b>${toneNote(p, t) && `. ${toneNote(p, t)}`}`;
const openQv = (k, n) => { const p = by[k], ts = tones(p), t = tone(p, n), v = shots(p, t), zalo = `<a class="btn line" href="${ZALO}" target="_blank" rel="noopener" data-ask="${k}"${pick(t)} data-msg="#qv-msg">${ico('chat')}Hỏi món này qua Zalo</a>`;
  qv.dataset.k = k; qv.innerHTML = `<article>
    <div class="d-head"><h2 id="qv-name" tabindex="-1" autofocus>${p.n}</h2><button class="icon" data-close aria-label="Đóng xem nhanh">${ico('x')}</button></div>
    <div class="qv-stage"><div class="qv-pics" id="qv-pics" tabindex="-1">${v.map(([, h]) => `<div class="pic">${h}</div>`).join('')}</div>${off(p)}
      ${v.length > 1 ? `<div class="qv-thumbs" role="group" aria-label="Ảnh của ${p.n}">${v.map(([s, h], i) => `<button data-shot="${i}" aria-pressed="${!i}" aria-label="Ảnh ${i + 1}, ${s.toLowerCase()}">${mini(h)}</button>`).join('')}</div>` : ''}</div>
    <div class="qv-info">
      <p class="mat">${p.m}${note(p)}</p>
      ${ts.length > 1 ? `<div class="tones" role="group" aria-label="Chọn màu">${ts.map(([c, s]) => `<button data-tone="${s}" aria-pressed="${s === t[1]}" aria-label="Màu ${s.toLowerCase()}"><i style="background:${c}"></i></button>`).join('')}<span id="qv-tone" role="status">${toneLine(p, t)}</span></div>` : ''}
      <ul class="qv-facts"><li>${ico('ruler')}${dim(p)}</li><li>${ico('truck')}Có sẵn. Đặt hôm nay, nhận từ ${when()} ở nội thành Hà Nội, TP.HCM. ${feeLine(p)}</li><li>${ico('shield')}${care(p)}. ${BACK}</li></ul>
      <a class="link" id="qv-full" href="${url(k, t[1])}">Xem đầy đủ ảnh và thông tin</a>
      ${zalo}
      <div class="qv-buy">${price(p)}${buyBtn(p, t)}${zalo}<p role="status" id="qv-msg"></p></div>
    </div></article><p class="sr" role="status"></p>`;
  open('qv');
};
// Chọn màu trong một khối (xem nhanh, khối mua ở trang sản phẩm): đánh dấu nút, rồi nút mua, nút hỏi, nút lưu mang theo màu đó
const setTone = (box, t) => { $$('[data-tone]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.tone === t[1]));
  $$('[data-add], [data-ask], [data-like]', box).forEach(b => b.dataset.pick = t[1]); showLiked(box);
  $$('[data-ask]', box).forEach(b => $(b.dataset.msg).textContent = ''); }; // câu đã chép là của màu cũ

// Hộp thoại: mở bằng @starting-style, đóng thì giữ mở đến khi chuyển động xong rồi mới close()
const open = id => { const d = $('#' + id);
  const cu = $$('dialog[open]').filter(o => o !== d); d.toggleAttribute('data-noi', cu.length > 0);
  cu.forEach(o => { o.dataset.noi = ''; o.close(); }); // hộp thay hộp: nền tối đổi chủ ngay, màn hình không nháy sáng
  if (d.open) return delete d.dataset.closing; // mở lại khi đang đóng dở
  if (id === 'search') { $('#q').value = ''; search(); }
  quiet(); d.showModal(); }; // ẩn thông báo trước: nút trong đó mất thì focus về nút giỏ, đóng hộp thoại sẽ quay lại đúng đó
const shut = d => {
  if (!d.open || 'closing' in d.dataset) return;
  if (RM.matches) return d.close();
  d.dataset.closing = '';
  Promise.race([Promise.allSettled(d.getAnimations({ subtree: true }).map(a => a.finished)), new Promise(r => setTimeout(r, 450))]).then(() => 'closing' in d.dataset && d.close());
};
$$('dialog').forEach(d => {
  d.addEventListener('cancel', e => { if (RM.matches) return; e.preventDefault(); shut(d); }); // Esc và bấm ra nền (closedby) cũng đóng có chuyển động
  d.addEventListener('close', () => delete d.dataset.closing);
  // Trình duyệt chưa có closedby: tự bắt cú bấm ra nền
  if (!('closedBy' in HTMLDialogElement.prototype)) d.addEventListener('click', e => { const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) shut(d); });
});

document.addEventListener('click', e => {
  const el = e.target.closest('button, a'), d = el?.dataset;
  if (!el) return;
  if (d.add) added([keyOf(d.add, d.pick)], el);
  if (d.all) { const ks = d.all.split(','), need = ks.filter(k => ![...cart.keys()].some(c => c.startsWith(k + '|'))); // món đã có trong giỏ thì không thêm lần nữa
    need.length ? added(need.map(k => keyOf(k)), el) : say(`Cả ${ks.length} món đã có trong giỏ`); }
  if (d.like) { const off = isLiked(d.like, d.pick); el.classList.remove('just'); off ? liked.delete(d.like) : (void el.offsetWidth, el.classList.add('just'), liked.set(d.like, own(d.like, d.pick))); saveLiked(); } // đã lưu màu khác thì đổi sang màu đang xem, không mất món
  if (d.q) { const q = clamp(cart.get(d.q) + +d.by); if (!q) remove(d.q); else { gone = null; cart.set(d.q, q); drawCart(); tell(`${nameOf(d.q)}, số lượng ${q}`); } }
  if (d.del) remove(d.del);
  if ('undo' in d && gone) { const { key, q, at } = gone, all = [...cart]; all.splice(at, 0, [key, q]); cart.clear(); all.forEach(x => cart.set(...x)); drawCart(); tell(`Đã thêm lại ${nameOf(key)}`); focus($(`[data-del="${key}"]`)); }
  if (d.say) { $('#q').value = d.say; search(); $('#q').focus(); }
  if (d.shot && el.closest('#qv')) $('#qv-pics').scrollTo({ left: $('#qv-pics').clientWidth * d.shot, behavior: RM.matches ? 'auto' : 'smooth' });
  // Xem nhanh, đổi màu: ảnh màu mới giải mã xong mới thay ảnh chính và ô ảnh nhỏ đầu tiên
  if (d.tone && el.closest('#qv')) { const p = by[qv.dataset.k], t = tone(p, d.tone), h = shots(p, t)[0][1]; setTone(qv, t);
    $('#qv-tone').innerHTML = toneLine(p, t); $('#qv-full').href = url(p.k, t[1]); $('#qv-pics').scrollTo({ left: 0, behavior: 'instant' });
    swap($('.pic', qv), h).then(good => good === false && tell(`Chưa tải được ảnh màu ${t[1].toLowerCase()}. Kiểm tra mạng rồi chọn lại màu này`)); if ($('[data-shot]', qv)) swap($('[data-shot]', qv), mini(h)); }
  // Liên kết tới một mục ngay trên trang này: đóng hộp rồi đưa focus tới mục đó, không để nó quay về nút mở menu
  const dlg = el.closest('dialog'), spot = dlg && el.hash && el.pathname === location.pathname && el.search === location.search && $(el.hash);
  if (spot) dlg.addEventListener('close', () => { spot.tabIndex = -1; focus(spot); }, { once: true });
  if ('close' in d || spot) shut(dlg);
  if (d.qv) openQv(d.qv, d.pick);
  if (d.open) open(d.open);
  // Hỏi Zalo: chép sẵn tên món, màu và giá để khách dán vào ô chat. Chép không được thì Zalo vẫn mở
  if (d.ask) (navigator.clipboard?.writeText(askText(d.ask, d.pick)) ?? Promise.reject()).then(() => 'Đã chép câu hỏi. Dán vào ô chat Zalo là xong.', () => 'Chưa chép được. Bạn nhắn tên món và màu giúp shop nhé.').then(t => $(d.msg).textContent = t);
});
// k: 'cart' hỏi cả đơn, còn lại là mã món kèm màu đang chọn
const askText = (k, n) => (k === 'cart' ? `Mình hỏi về đơn: ${[...cart].map(([key, q]) => { const [k, t] = key.split('|'); return `${q} × ${by[k].n}${t ? ' màu ' + t.toLowerCase() : ''}`; }).join(', ')}, tiền hàng ${vnd(sum())}`
  : `Mình hỏi về ${by[k].n}, màu ${tone(by[k], n)[1].toLowerCase()}, ${vnd(by[k].p)}`).replace(/\u00a0/g, ' ');
// Vuốt ảnh trong xem nhanh thì ô ảnh nhỏ đổi theo
qv.addEventListener('scroll', e => { const s = e.target; if (s.id === 'qv-pics') $$('[data-shot]', qv).forEach((b, i) => b.setAttribute('aria-pressed', i === Math.round(s.scrollLeft / s.clientWidth))); }, true);
// Chờ mọi tệp chạy xong, để khối facts() do trang chèn cũng có mặt. Hình ở nửa dưới trang: đứng chờ ở dạng tròn (.wait), cuộn tới tầm mắt mới bung thành hình của nó, một lần (.in)
if (!RM.matches) addEventListener('DOMContentLoaded', () => {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.replace('wait', 'in'); io.unobserve(e.target); } }), { threshold: .3 });
  $$('.helps, .logo.big').forEach(el => { el.classList.add('wait'); io.observe(el); });
});
