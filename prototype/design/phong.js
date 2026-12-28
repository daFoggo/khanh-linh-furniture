// Trang mua theo phòng: ảnh phòng kèm các món trong ảnh, rồi các món khác hợp với phòng đó. phong.html?phong=khach | an | ngu | lam-viec
{
const MORE = [['sofa-vang', 'ban-tra-tron', 'ghe-canh', 'ke-tivi', 'sofa-da-bo', 'ban-tra-doi', 'ghe-khung-go', 'den-cau'],
  ['ban-an-tron', 'ghe-den', 'ghe-nhung-cam', 'den-tha', 'ghe-kem', 'ghe-dan', 'ghe-xanh-reu', 'sanh'],
  ['giuong-go', 'tab', 'den-xanh', 'tu-dai', 'giuong-xam', 'tu-vay', 'den-dong', 'ghe-tron'],
  ['ghe-da-xoay', 'den-dong', 'tu-vay', 'ghe-tron', 'den-cau', 'ke-tivi', 'ghe-den', 'den-xanh']];
const SHAPE = [['cookie4', 'flower'], ['sunny', 'cookie6'], ['clover', 'cookie4'], ['gem', 'clover']];
const at = Math.max(0, ROOMS.findIndex((_, i) => roomUrl(i).endsWith('=' + new URLSearchParams(location.search).get('phong')))); // đường dẫn lạ thì về phòng khách
const [name, pic, picAlt, pos, keys] = ROOMS[at], low = name.toLowerCase(), sum = keys.reduce((a, k) => a + by[k].p, 0);
console.assert(MORE.length === ROOMS.length && MORE.every((l, i) => new Set(l).size === 8 && l.every(k => by[k] && !ROOMS[i][4].includes(k))), 'MORE: mã lạ hoặc trùng món trong ảnh');

document.title = `${name} · Khánh Linh`;
$('#phongs').innerHTML = ROOMS.map(([n, s, , p], i) => `<a href="${roomUrl(i)}"${i === at ? ' aria-current="page"' : ''} style="--s0:var(--s-${SHAPE[i][0]});--s1:var(--s-${SHAPE[i][1]})"><img src="${IMG}${s}-m.webp" alt="" width="1000" height="1000" style="object-position:${p}" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E'"><span class="lab">${n}</span></a>`).join('');
$('#phong-nay').innerHTML = `<div class="lead-photo"><img ${sset(pic, '(max-width: 767px) 100vw, 58vw')} alt="${picAlt}" width="1000" height="1000" style="object-position:${pos}"></div>
  <div class="lead-side"><h1 id="h-phong">${name}</h1><p class="mat">${keys.length} món trong ảnh, còn sẵn hàng</p>
    <h2 class="sr">Các món trong ảnh</h2><ul class="rows">${keys.map(k => row(by[k], addBtn(by[k]))).join('')}</ul>
    <dl class="sums"><div class="total"><dt>Cả ${keys.length} món</dt><dd>${vnd(sum)}</dd></div></dl>
    <button class="btn buy big two" data-all="${keys}"><span>Thêm cả ${keys.length} món</span><span aria-hidden="true">${ico('check')}Đã thêm</span></button>
    <p class="mat">${feeLine({ p: sum })} ở nội thành Hà Nội, TP.HCM</p></div>`;
$('#h-them').textContent = `Thêm cho ${low}`;
$('#them').innerHTML = MORE[at].map(k => card({ ...by[k], w: 0 })).join('');
}
