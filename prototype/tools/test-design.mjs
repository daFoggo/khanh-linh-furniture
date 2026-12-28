// node tools/test-design.mjs  -> kiểm hệ thiết kế, không cần trình duyệt: CSS chỉ dùng mã Tailwind, bản dựng mới nhất, tài liệu khớp code, phần chép giữa các trang giống nhau
import fs from 'fs'; import path from 'path'; import postcss from 'postcss'; import { build, stamp, version } from './build.mjs';
const D = path.join(import.meta.dirname, '../design/'), rd = f => fs.readFileSync(D + f, 'utf8').replace(/\r/g, ''), ls = (d, e) => fs.readdirSync(D + d).filter(f => f.endsWith(e));
const bad = [], ok = (c, m) => { n++; c || bad.push(m); }; let n = 0;
const src = ls('src', '.css'), html = ls('', '.html'), js = ls('', '.js'), web = [...html, ...js], all = web.map(rd).join('\n');

/* 1. CSS nguồn chỉ dùng thang Tailwind */
const defined = new Set([...(rd('css/app.css') + rd('shapes/shapes.css') + src.map(f => rd('src/' + f)).join('\n') + all).matchAll(/(--[\w-]+)['"]?\s*[:,]/g)].map(m => m[1]));
const LINE = /^(border|outline|box-shadow|text-underline-offset|text-decoration)/, FIT = /--(ar|s|th|cap)\b|100cq/; // FIT: phép đặt món đồ vừa ô ảnh, tính theo tỉ lệ thật của ảnh
const GLYPH = /\.off|\.burst|\.logo|\.room-tabs|\.spinner/; // hình đi theo cỡ của chữ ngay cạnh nên đo bằng em
const STEP = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96], step = x => STEP.includes(Math.abs(x));
const COLOR = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const ONLY = { 'font-weight': [400, 500, 600, 700, 'inherit', '400 800'], 'z-index': [-1, 0, 1, 2, 3, 10, 20, 30, 40, 50, 'auto'], scale: [0, .5, .75, .9, .95, 1, 1.05, 1.1, 1.25, 1.5, 'none'] };
ONLY['stroke-width'] = [1, 2, 3]; const FIXED = { '--spacing': '4px', '--breakpoint-xs': '24rem', '--height-short': '45rem', '--height-low': '32rem', '--duration-fast': '150ms', '--duration-base': '200ms', '--duration-slow': '300ms', '--duration-exit': '150ms' };
for (const f of src) postcss.parse(rd('src/' + f)).walk(d => { const at = `src/${f}:${d.source.start.line}`;
  if (d.type === 'atrule' && /^(media|container)$/.test(d.name)) ok(!/\d(px|r?em)\b/.test(d.params), `${at} mốc màn hình viết tay: ${d.params}. Dùng theme(--breakpoint-*)`);
  if (d.type === 'atrule' && d.name === 'apply') ok(0, `${at} không dùng @apply: viết var(--…) và --spacing(n)`);
  if (d.type !== 'decl' || d.parent.name === 'font-face') return; const p = d.prop, v = d.value.replace(/url\("[^"]*"\)|url\([^)]*\)/g, ''), sel = d.parent.selector || d.parent.parent?.selector || '', no = (c, m) => ok(!c, `${at} ${p}: ${d.value.slice(0, 90)}\n    ${m}`);
  no(/#[\da-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab)\(/i.test(v) && !/mask/.test(p), 'màu viết tay: dùng token màu');
  for (const [, x] of v.matchAll(/--spacing\(([^)]+)\)/g)) no(!step(+x), 'không phải bậc của thang khoảng cách');
  for (const [, x, u] of v.matchAll(/(?<![\w-])(-?[\d.]+)(px|rem|em|ch|vw|vh|svh|dvh|cqw|cqh|ms|s)\b/g)) { const k = Math.abs(+x); if (k === 0) continue;
    if (u === 'px') no(!(k === 1 || p === '--spacing' || LINE.test(p) && [2, 4].includes(k)), `${x}px: dùng --spacing(n)`);
    else if (u === 'em') no(!GLYPH.test(sel), 'em: chỉ dùng cho hình đi theo chữ');
    else if (/^(vw|svh|dvh)$/.test(u)) no(![50, 75, 100].includes(k), `${x}${u}: chỉ 50, 75, 100`); else if (u === 'vh') no(1, 'dùng svh');
    else if (/^cq/.test(u)) no(!FIT.test(v) && p !== '--th', 'cq chỉ dùng để đặt món vừa ô ảnh'); else if (u === 'ch') no(k !== 65, 'dùng 65ch (max-w-prose) hoặc var(--container-*)');
    else if (/^m?s$/.test(u)) no(!(f === 'theme.css' || [75, 100, 150].includes(k) && u === 'ms' || /loader|spinner/.test(sel + v) || /morph|breathe/.test(v)), 'dùng var(--duration-*)'); else no(!/^--(breakpoint-xs|height-(short|low))$|^--spacing$/.test(p), `${x}${u}: dùng --spacing(n) hoặc var(--container-*)`); }
  if (ONLY[p]) no(!ONLY[p].some(o => o === v || !isNaN(v) && o === +v), `chỉ dùng ${ONLY[p].join(', ')}`); if (p === 'opacity') no(Math.round(v * 1000) % 50, 'độ mờ theo bậc 5%'); if (FIXED[p] && f === 'theme.css') no(v !== FIXED[p], `phải là ${FIXED[p]}`);
  if (f !== 'theme.css') no(new RegExp(`--color-(${COLOR}|black|white)|cubic-bezier|linear\\(\\s*[0.]`).test(v), 'gọi vai trò trong theme.css, không gọi thẳng màu hay đường cong');
  if (/^(background|color|border|box-shadow|outline|fill|stroke)/.test(p) && !/mask/.test(p)) no(/(?<![\w-])(black|white|tomato|red|blue|green|gray|grey|orange|yellow|pink|purple|silver|gold|navy)(?![\w-])/i.test(v), 'màu viết bằng tên: dùng token màu');
  no(/%23(?!000')[\da-f]{3,6}/i.test(d.value), 'màu viết tay trong ảnh SVG: dùng currentColor'); no(/calc\([^)]*(\d\s*\*\s*1px|var\(--spacing\))/.test(v) && f !== 'theme.css', 'dùng --spacing(n)');
  if (p === 'box-shadow') for (let t = v, u; ; t = u) { u = t.replace(/\([^()]*\)/g, m => m === '(--shadow-2xl)' ? '‹2xl›' : ''); if (u !== t) continue; for (const s of t.split(',')) no(!/^\s*(none|var‹2xl›|(inset )?0 (0|-?1px) 0 .*)$/.test(s), 'bóng viết tay: dùng var(--shadow-*)'); break; }
  if (/^(width|height|min-width|max-width|min-height|max-height|flex-basis)$/.test(p)) for (const [, x] of v.matchAll(/(?<![\w.])([\d.]+)%/g)) no(+x % 5 && ![100 / 3, 200 / 3, 100 / 12].some(q => Math.abs(q - x) < .1), `${x}%: dùng bậc 5% hoặc phân số`);
  no(/\d(pt|pc|cm|mm|in|ex|vmin|vmax|lvh|lvw|svw|dvw|vi|vb)\b/.test(v), 'đơn vị ngoài thang'); if (/^(padding|gap|row-gap|column-gap)/.test(p)) no(/\d%/.test(v.replace(/\b100%/g, '')), 'dùng --spacing(n)');
  if (p === 'font-size' && !(/\.logo|\.count/.test(sel) && v.startsWith('--spacing('))) no(!/^(var\(--text-[\w-]+\)|inherit)( !important)?$/.test(v), 'cỡ chữ: dùng var(--text-*)');
  no(/(?<![\w-])ease(-in|-out|-in-out)?(?![\w-])/.test(v) && !/breathe/.test(v), 'dùng var(--ease-*)'); no(/--spacing\([^)]*\) \* [\d.]*\.\d|[\d.]*\.\d+ \* --spacing/.test(v), 'chọn bậc khác thay vì nhân số lẻ'); if (p === 'font') no(/\/\s*[\d.]+/.test(v), 'dùng var(--leading-*)');
  if (/^(margin|padding)/.test(p)) no(/(?<![\w.-])1px/.test(v) && !/calc/.test(v) && !/::|optical|canh/.test(sel) && p !== 'margin', 'dùng --spacing(n)'); if (/^margin/.test(p)) no(/\d%/.test(v.replace(/\b(50|100)%/g, '')), 'dùng --spacing(n)'); if (p === 'transform') no(/scale|translate|rotate\((?!360deg)/.test(v), 'viết bằng scale, translate, rotate');
  if (p === 'letter-spacing') no(!/^(var\(--tracking-\w+\)|0|normal|inherit)$/.test(v), 'dùng var(--tracking-*)');
  if (p === 'line-height') no(!/var\(--(leading|text|spacing)|--spacing\(|^(1|0|inherit)$/.test(v), 'dùng var(--leading-*)');
  if (/radius$/.test(p) && !p.startsWith('--')) no(!/^(0|50%|inherit|calc\(.*var\(--radius.*|((0|var\(--radius-[\w-]+\))\s*)+)$/.test(v), 'dùng var(--radius-*)');
  for (const [, x] of v.matchAll(/var\((--[\w-]+)/g)) no(!defined.has(x), `${x} chưa khai ở đâu`); });
for (const f of web) if (f !== 'anh-mon.js') { const t = rd(f); ok(!/<style[\s>]/.test(t.replace(/<noscript>.*?<\/noscript>/gs, '')), `${f}: không viết <style> trong trang, thêm vào src/`);
  for (const [, , s] of t.matchAll(/style=(["'])((?:(?!\1).)*)\1/g)) { ok(!/(?<![\w.-])(?!0px)[\d.]+(px|r?em|m?s)\b|#[\da-f]{3,8}\b/i.test(s.replace(/\$\{[^}]*\}/g, '')), `${f} style viết tay: ${s.slice(0, 90)}`); for (const [, p, x] of s.matchAll(/(opacity|z-index|scale)\s*:\s*([\d.]+)/g)) ok(p === 'opacity' ? Math.round(x * 1000) % 50 === 0 : ONLY[p].includes(+x), `${f} style viết tay: ${p}: ${x}`); ok(!/(^|;)\s*(color|background|background-color|border-color):\s*(?!var\(|\$\{|inherit|transparent)/i.test(s), `${f} màu viết tay: ${s.slice(0, 90)}`); for (const [, x] of s.matchAll(/var\((--[\w-]+)\)/g)) ok(defined.has(x), `${f}: ${x} chưa khai ở đâu`); }
  for (const [, , s] of t.matchAll(/class=(["'])((?:(?!\1).)*)\1/g)) ok(!/\[[^\]]*(\d(px|r?em|%|m?s)|#[\da-f]{3})/i.test(s) && !new RegExp(`(^|\\s|:)(bg|text|border|ring|fill|stroke|from|to|via)-(${COLOR})-\\d`).test(s), `${f} class ngoài thang: ${s.slice(0, 90)}`);
  if (f.endsWith('.js')) { for (const [m, , v] of t.matchAll(/(?:\.style\.\w+\s*=\s*|setProperty\([^,]+,\s*|setAttribute\(['"]style['"],\s*)(["'`])((?:(?!\1).)*)\1/g)) ok(!/\d(px|r?em|m?s)\b|#[\da-f]{3,8}\b|(rgb|hsl|oklch)a?\(/i.test(v.replace(/\$\{[^}]*\}/g, '')), `${f} style viết tay: ${m}`); for (const [m] of t.matchAll(/\.style\.\w*(?:color|background|fill|stroke)\w*\s*=\s*["'`][a-z]+["'`]/gi)) ok(0, `${f} màu viết tay: ${m}`); ok(!/Object\.assign\([^,]*\.style/.test(t), `${f}: đặt style bằng class, không dùng Object.assign`); for (const [, m] of t.matchAll(/matchMedia\(["'`]([^"'`]*)/g)) ok(!/\d/.test(m) || /\b(24|40|48|64|80|96)rem/.test(m), `${f} mốc màn hình lạ: ${m}`); }
  for (const [, m] of t.matchAll(/(?:max|min)-width: (\d+)px/g)) ok([383, 639, 767, 1023, 1279, 1535].includes(+m), `${f} mốc ảnh lạ: ${m}px`); }

/* 2. Bản dựng */
const out = await build(), ver = version(out);
for (const [k, v] of Object.entries(out)) ok(fs.existsSync(`${D}css/${k}.css`) && rd(`css/${k}.css`) === v, `css/${k}.css cũ: chạy node tools/build.mjs`);
for (const f of ls('css', '.css')) ok(f.slice(0, -4) in out, `css/${f} không còn nguồn: chạy node tools/build.mjs`);
const lint = fs.readFileSync(path.join(import.meta.dirname, 'lint.css'), 'utf8'); for (const f of src) if (f !== 'app.css') ok(lint.includes(`design/src/${f}"`), `tools/lint.css: thêm @import "../design/src/${f}" layer(components)`);
for (const f of html) ok(rd(f) === stamp(rd(f), ver), `${f}: mã ?v= cũ, chạy node tools/build.mjs`);

for (const f of html) for (const [, l] of rd(f).matchAll(/(?:href|src)="(?!https?:)([^"?#]+\.(?:css|js))/g)) ok(fs.existsSync(D + l), `${f}: không có tệp ${l}`);

/* 2b. Tương phản: đúng những cặp màu mà trang mẫu bày ra */
const TOK = Object.fromEntries([...out.app.matchAll(/^\s*(--[\w-]+): ([^;]+);/gm)].reverse().map(m => [m[1], m[2]])), val = n => { let v = TOK[n], m; while ((m = v?.match(/^var\((--[\w-]+)/))) v = TOK[m[1]]; return v; };
const lum = n => { const v = val('--' + n); if (v === '#fff') return 1; const m = v?.match(/^oklch\(([\d.]+)(%?) ([\d.]+) ([\d.]+)\)$/); if (!m) return NaN; const L = m[1] / (m[2] ? 100 : 1), a = m[3] * Math.cos(m[4] * Math.PI / 180), b = m[3] * Math.sin(m[4] * Math.PI / 180);
  const [l, u, s] = [L + .3963377774 * a + .2158037573 * b, L - .1055613458 * a - .0638541728 * b, L - .0894841775 * a - 1.291485548 * b].map(x => x ** 3), c = x => Math.min(1, Math.max(0, x));
  return .2126 * c(4.0767416621 * l - 3.3077115913 * u + .2309699292 * s) + .7152 * c(-1.2684380046 * l + 2.6097574011 * u - .3413193965 * s) + .0722 * c(-.0041960863 * l - .7034186147 * u + 1.707614701 * s); };
const pairs = [...(rd('mau.js').match(/put\('cap', \[([^]*?)\]\.map/)?.[1] ?? '').matchAll(/\['([\w-]+)', '([\w-]+)', '([^']+)'(?:, ([\d.]+))?\]/g)].concat(['sky', 'blush', 'butter', 'leaf'].flatMap(k => ['', '-2', '-3'].map(s => [0, k + s, 'foreground', 'Chữ trên tông ' + k + s]))); ok(pairs.length > 20, 'mau.js: không đọc được bảng cặp màu');
for (const [, bg, fg, use, min = 4.5] of pairs) { const a = lum(bg), b = lum(fg), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); ok(r >= +min, `Tương phản ${bg} và ${fg} (${use}): ${r.toFixed(2)}, cần ${min}`); }

/* 3. Tài liệu khớp code */
const md = rd('DESIGN.md'), idx = rd('COMPONENTS.md'), css = src.map(f => rd('src/' + f)).join('\n').replace(/\/\*[^]*?\*\//g, ''), has = c => new RegExp(`\\.${c}(?![\\w-])`).test(css);
for (const [name, t] of [['DESIGN.md', md], ['COMPONENTS.md', idx]]) for (const [, f, id] of t.matchAll(/`@([^\s`#]+\.\w+)(?:#([^\s`]+))?`/g)) { const there = fs.existsSync(D + f); ok(there, `${name}: không có tệp ${f}`); if (there && id) ok(rd(f).includes(`id="${id}"`), `${name}: ${f} không có mục #${id}`); }
const TOKEN = /^(text|radius|shadow|duration|ease|leading|tracking|breakpoint|spacing)-[\w-]+$/;
for (const [, t] of md.matchAll(/`([\w-]+)`/g)) if (TOKEN.test(t) && !t.startsWith('text-wrap')) ok(defined.has('--' + t), `DESIGN.md: token ${t} không có`);
for (const [, t] of (rd('src/theme.css').match(/^:root\s*{([^]*?)^}/m)?.[1] ?? '').matchAll(/--([\w-]+):/g)) ok(new RegExp('`' + t.replace(/-[23]$|-foreground$|^(inverse|primary)-\\w+$/, '') + '(-\\*)?`').test(md) || new RegExp('`' + t + '`').test(md), `DESIGN.md: chưa nói tới --${t}`);
const h2 = [...md.matchAll(/^## (.+)$/gm)].map(m => m[1]); ok(h2.join('|') === "Overview|Colors|Typography|Layout|Elevation & Depth|Shapes|Motion & Micro-interaction|Voice & Content Strategy|Components|Do's and Don'ts", 'DESIGN.md: thứ tự mục H2 sai chuẩn');
const code = [...idx.matchAll(/`([^`\n]+)`/g)].map(m => m[1]), named = new Set(code.flatMap(c => /^\./.test(c) ? [...c.matchAll(/\.([a-z][\w-]*)/g)].map(m => m[1]) : []));
for (const c of named) if (!/^(css|js|html|mjs)$/.test(c)) ok(has(c), `COMPONENTS.md: .${c} không còn trong CSS`);
for (const l of idx.split('\n')) { const w = l.split('|')[2]?.match(/^(.*) ở `(src\/[\w-]+\.css)`/); if (w) for (const [, c] of w[1].matchAll(/`\.([\w-]+)`/g)) ok(new RegExp(`\\.${c}(?![\\w-])`).test(rd(w[2])), `COMPONENTS.md: .${c} không nằm trong ${w[2]}`); }
for (const c of code) { const f = c.match(/^(\w+)\(/)?.[1]; if (f) ok(new RegExp(`\\b(const ${f} =|${f} = )`).test(js.map(rd).join('\n')), `COMPONENTS.md: hàm ${f} không có`); }
for (const [, c] of (idx.split('```html')[1] ?? '').matchAll(/class="([^"]+)"/g)) c.split(' ').forEach(x => ok(has(x), `COMPONENTS.md: khung HTML dùng .${x}, không có trong CSS`));
const roots = new Set(); postcss.parse(rd('src/style.css')).walkRules(r => r.selectors.forEach(s => { const m = s.match(/^[a-z]*\.([a-z][\w-]*)/); m && roots.add(m[1]); })); for (const c of roots) ok(named.has(c), `COMPONENTS.md: thiếu .${c}`);

/* 4. Phần chép giữa các trang. Bản gốc: index.html */
const part = (f, re) => rd(f).match(re)?.[0].replace(/ aria-current="[^"]*"/g, '').replace(/href="(#top|index\.html)" aria-label="Khánh Linh, về [^"]*"/g, 'LOGO').replace(/href="(index\.html)?#/g, 'href="#').replace(/\s+/g, ' ');
for (const [t, re, skip] of [['đầu trang', /<header class="head"[^]*?<\/header>/, 'thanh-toan.html'], ['chân trang', /<footer class="foot"[^]*?<\/footer>/]]) for (const f of html) if (f !== skip) ok(part(f, re) === part('index.html', re), `${f}: ${t} khác index.html`);
const sym = f => Object.fromEntries([...rd(f).matchAll(/<symbol id="([^"]+)"[^>]*>([^]*?)<\/symbol>/g)].map(m => [m[1], m[2]])), S0 = sym('mau.html');
for (const f of html) for (const [k, v] of Object.entries(sym(f))) ok(S0[k] === v, `${f}: icon ${k} khác trang mẫu`);

console.log(bad.length ? bad.join('\n') : 'Hệ thiết kế khớp', `\n${n - bad.length}/${n} điều kiện đạt`); process.exitCode = bad.length ? 1 : 0;
