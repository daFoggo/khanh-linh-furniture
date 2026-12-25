// Kiểm design/DESIGN.md: màu, cỡ chữ, bo góc, khoảng cách, chuyển động khớp tokens.css (và mốc điện thoại trong style.css); mọi {tham.chiếu} và @tệp#mục tồn tại; đúng thứ tự mục
import fs from 'fs'; import path from 'path';
const D = path.join(import.meta.dirname, '../design/'), css = f => fs.readFileSync(D + f, 'utf8').replace(/\/\*[^]*?\*\//g, ''), md = fs.readFileSync(D + 'DESIGN.md', 'utf8').replace(/\r/g, '');
const vars = s => Object.fromEntries([...s.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const T = vars(css('tokens.css').match(/:root\s*{([^}]*)}/)[1]), M = { ...T, ...vars(css('style.css').match(/@media \(width < 50em\) {\s*:root\s*{([^}]*)}/)[1]) };
T.top ??= css('style.css').match(/--top:\s*([^;]+);/)?.[1]; // --top đang khai ở style.css, ngoài tokens.css
const bad = [], ok = (c, m) => { n++; c || bad.push(m); }; let n = 0;
// Front matter chỉ dùng thụt dòng hai dấu cách và giá trị một dòng. shortcut: không đọc danh sách hay chuỗi nhiều dòng, thêm gói yaml khi tài liệu cần tới
const [, fm, body] = md.match(/^---\n([^]*?)\n---\n([^]*)$/), Y = {}, at = [Y];
for (const l of fm.split('\n')) { const m = l.match(/^((?:  )*)([\w-]+):(?: (.*))?$/); if (!m) { bad.push('không đọc được dòng: ' + l); continue; }
  const d = m[1].length / 2, o = at[d]; ok(!(m[2] in o), 'trùng khóa ' + m[2]); if (m[3] === undefined) { o[m[2]] = {}; at[d + 1] = o[m[2]]; } else o[m[2]] = m[3].replace(/^"(.*)"$/, '$1'); }
const get = p => p.split('.').reduce((o, k) => o?.[k], Y), deref = v => /^{.*}$/.test(v) ? deref(get(v.slice(1, -1))) : v;
const real = (v, S) => v?.replace(/var\(--([\w-]+)\)/g, (_, k) => real(S[k], S)), num = v => v?.replace(/"/g, "'").replace(/(^|[^\d])0\./g, '$1.').replace(/\s+/g, '');
const same = (where, got, want) => ok(want !== undefined && num(got) === num(want), `${where}: tài liệu ghi ${got}, token là ${want}`);
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? flat(v, p + k + '.') : [[p + k, v]]);

const colors = Object.keys(T).filter(k => /^oklch/.test(real(T[k], T)));
colors.forEach(k => ok(k in Y.colors, 'thiếu màu ' + k)); for (const k in Y.colors) same('colors.' + k, deref(Y.colors[k]), real(T[k], T));
for (const [S, o, p, i] of [[T, Y.typography, '', 2], [M, Y.typography.mobile, 'mobile.', 1]]) for (const k in o) { if (k === 'mobile') continue; const w = `typography.${p}${k}`, c = T['text-' + k]?.match(/^clamp\((.+?),.+,(.+)\)$/);
  same(w + '.fontSize', o[k].fontSize, c ? c[i].trim() : S['text-' + k]); same(w + '.fontFamily', o[k].fontFamily, T['font-sans']); ok(['tight', 'snug', 'normal'].some(l => T['leading-' + l] === o[k].lineHeight), w + '.lineHeight không có trong token'); }
Object.keys(T).filter(k => k.startsWith('text-')).forEach(k => ok(Y.typography[k.slice(5)], 'thiếu cỡ chữ ' + k));
Object.keys(T).filter(k => k.startsWith('radius-')).forEach(k => ok(Y.rounded[k.slice(7)], 'thiếu bo góc ' + k));
for (const [S, o, p] of [[T, Y.rounded, ''], [M, Y.rounded.mobile, 'mobile.']]) for (const k in o) k !== 'mobile' && same(`rounded.${p}${k}`, o[k], real(S['radius-' + k], S));
for (const k in M) if (/^radius/.test(k) && M[k] !== T[k]) ok(Y.rounded.mobile[k === 'radius' ? 'lg' : k.slice(7)], 'thiếu bo góc điện thoại ' + k);
for (const k of ['pad', 'bleed', 'gap', 'head', 'top', 'sec']) if (T[k]) { const px = v => v.match(/^(?:max\()?([\d.]+px)/)?.[1]; same('spacing.' + k, Y.spacing[k], px(T[k])); if (M[k] !== T[k]) same('spacing.mobile.' + k, Y.spacing.mobile[k], px(M[k])); }
for (const k in Y.motion) { ok(Object.keys(T).some(t => t.startsWith('duration-') && T[t] === Y.motion[k].duration), `motion.${k}.duration không có trong token`); ok(['smooth', 'bouncy', 'springy'].some(t => num(T[t]) === num(Y.motion[k].timingFunction)), `motion.${k}.timingFunction không có trong token`); }
for (const [k, v] of flat(Y)) for (const [, r] of String(v).matchAll(/{([^}]+)}/g)) ok(get(r) !== undefined, `${k}: tham chiếu {${r}} không tồn tại`);
for (const [, f, id] of body.matchAll(/`@([^\s`#]+\.\w+)(?:#([^\s`]+))?`/g)) { const there = fs.existsSync(D + f); ok(there, 'không có tệp ' + f); if (there && id) ok(fs.readFileSync(D + f, 'utf8').includes(`id="${id}"`), `${f} không có mục #${id}`); }
const h2 = [...body.matchAll(/^## (.+)$/gm)].map(m => m[1]), want = ['Overview', 'Colors', 'Typography', 'Layout', 'Elevation & Depth', 'Shapes', 'Motion & Micro-interaction', 'Voice & Content Strategy', 'Components', "Do's and Don'ts"];
ok(h2.join('|') === want.join('|'), 'thứ tự mục H2: ' + h2.join(', ')); ok(Y.version === 'alpha' && Y.name && Y.description, 'thiếu version, name hoặc description');
console.log(bad.length ? bad.join('\n') : 'DESIGN.md khớp', `\n${n - bad.length}/${n} điều kiện đạt`); process.exitCode = bad.length ? 1 : 0;
