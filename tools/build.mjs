// node tools/build.mjs [--watch | --check]  -> dựng design/src/*.css bằng Tailwind v4 ra design/css/. Bản dựng được commit để mở web không cần cài gì
import { compile } from '@tailwindcss/node'; import { Scanner } from '@tailwindcss/oxide'; import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const SRC = path.join(import.meta.dirname, '../design/src/'), OUT = path.join(SRC, '../css/');
const read = f => fs.readFileSync(SRC + f + '.css', 'utf8').replace(/\r/g, '');
export const build = async () => { const out = {}, opt = { base: SRC, onDependency() {}, customCssResolver: async id => id.startsWith('tailwindcss/') ? path.join(import.meta.dirname, 'node_modules', id) : undefined };
  const app = await compile(read('app'), opt); out.app = app.build(new Scanner({ sources: app.sources }).scan());
  // CSS riêng của trang: cùng lớp components với CSS chung, nạp sau nên thắng khi cùng độ mạnh
  for (const p of fs.readdirSync(SRC).filter(f => f.endsWith('.css') && !['app.css', 'theme.css', 'style.css'].includes(f)).map(f => f.slice(0, -4))) out[p] = (await compile(`@reference "./app.css";\n@layer components {\n${read(p)}\n}`, opt)).build([]);
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `/* Bản dựng từ design/src/${k}.css, đừng sửa ở đây. Dựng lại: node tools/build.mjs */\n${v.trim()}\n`])); };
// Mã ?v= tính từ nội dung CSS và JS, nên sửa gì thì khách cũng nhận bản mới
export const version = out => { const D = path.join(SRC, '..'), h = createHash('sha256'); Object.keys(out).sort().forEach(k => h.update(out[k]));
  for (const f of ['shapes/shapes.css', ...fs.readdirSync(D).filter(f => f.endsWith('.js')).sort()]) h.update(fs.readFileSync(path.join(D, f), 'utf8').replace(/\r/g, '')); return h.digest('hex').slice(0, 8); };
export const stamp = (html, v) => html.replace(/((?:href|src)="(?!https?:)[^"?]+\.(?:css|js))(?:\?v=\w+)?"/g, `$1?v=${v}"`);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) {
  const D = path.join(SRC, '..'), pages = v => fs.readdirSync(D).filter(f => f.endsWith('.html')).map(f => { const old = fs.readFileSync(path.join(D, f), 'utf8'); return [f, old, stamp(old, v)]; }).filter(([, a, b]) => a !== b);
  const extra = o => fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => f.endsWith('.css') && !(f.slice(0, -4) in o)) : []; // bản dựng của trang đã xóa
  const same = f => { try { return fs.readFileSync(path.join(D, f), 'utf8') === mine[f]; } catch { return false; } }; // git có thể xóa rồi ghi lại tệp giữa chừng
  const mine = {}; // trang vừa đổi mã ?v= thì --watch không dựng lại lần nữa
  const run = async () => { const o = await build(), v = version(o); if (process.argv.includes('--check')) { const old = Object.keys(o).filter(k => !fs.existsSync(`${OUT}${k}.css`) || fs.readFileSync(`${OUT}${k}.css`, 'utf8').replace(/\r/g, '') !== o[k]).concat(pages(v).map(p => p[0]), extra(o));
      console.log(old.length ? 'Bản dựng cũ: ' + old.join(', ') : 'Bản dựng khớp'); process.exitCode = old.length ? 1 : 0; return; }
    fs.mkdirSync(OUT, { recursive: true }); for (const k in o) fs.writeFileSync(`${OUT}${k}.css`, o[k]); for (const f of extra(o)) fs.rmSync(OUT + f);
    for (const [f, , now] of pages(v)) fs.writeFileSync(path.join(D, f), mine[f] = now); console.log(Object.entries(o).map(([k, v]) => `${k} ${(v.length / 1024).toFixed(0)}KB`).join(', ')); };
  const watch = process.argv.includes('--watch'), say = e => { console.error(e.message); if (!watch) process.exitCode = 1; };
  await run().catch(say);
  if (watch) { let t; const again = (_, f) => { if (f?.startsWith('css') || mine[f] && same(f)) return; clearTimeout(t); t = setTimeout(() => run().catch(say), 80); }; fs.watch(path.join(SRC, '..'), { recursive: true }, again); } }
