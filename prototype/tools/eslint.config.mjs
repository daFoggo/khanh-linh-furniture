// pnpm lint: class trong HTML và trong chuỗi HTML của JS phải có thật, đúng mã Tailwind, không trùng, không chọi nhau, không số riêng
import tailwind from 'eslint-plugin-better-tailwindcss'; import html from '@html-eslint/parser';
const COLOR = '(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';

// Web vẽ phần lớn HTML bằng chuỗi trong JS. Bộ tách này đưa từng class="…" ra HTML giả ở đúng dòng cũ. Mẩu dính với ${…} thì bỏ, vì chưa biết tên đầy đủ
const classesInJs = { meta: { name: 'class-trong-js', version: '1' }, supportsAutofix: false,
  preprocess(text) { const lines = text.split('\n').map(l => { const found = [];
      // Phần chữ cố định của class="…", rồi từng chuỗi trong ${…}. Chuỗi đem so sánh (s === 'on') hay làm khóa (['on']) không phải class
      const inner = c => [...c.replace(/[!=]==?\s*(['"`]).*?\1|(['"`])[^'"`]*\2\s*[!=]==?|\[(['"`])[^'"`]*\3\]|(['"`])[^'"`]*\4\.|\.\w+\([^)]*\)/g, '').matchAll(/(['"`])((?:(?!\1).)*)\1/g)].map(m => m[2]);
      for (const { index, 0: m } of l.matchAll(/(?<=\s)class=(["'])/g)) { const q = m.at(-1), start = index + m.length; let i = start, deep = 0, open = 0, s = '';
        for (; i < l.length && (deep || l[i] !== q); i++) { if (l.startsWith('${', i)) { if (!deep++) open = i + 2; i++; } else if (deep && l[i] === '{') deep++; else if (deep && l[i] === '}') { if (!--deep) { const glued = /\S/.test(s.at(-1) ?? ' '), tail = /[^\s"']/.test(l[i + 1] ?? ' ');
            for (const x of inner(l.slice(open, i))) found.push(x.replace(glued ? /^\S+/ : /^$/, '').replace(tail ? /\S+$/ : /^$/, '')); s += '\u0001'; } } else if (!deep) s += l[i]; }
        found.push(s); }
      for (const [, a] of l.matchAll(/classList\.(?:add|remove|toggle|replace)\(([^)]*)/g)) found.push(...inner(a)); for (const [, a] of l.matchAll(/className\s*\+?=\s*([^;,]*)/g)) found.push(...inner(a));
      return found.map(c => `<i class="${c.split(/\s+/).filter(x => x && !/[\u0001${}'`<>()?+]/.test(x.replace(/\[.*\]/, ''))).join(' ')}"></i>`).join(''); });
    return [{ text: lines.join('\n'), filename: 'class.html' }]; },
  postprocess: list => list.flat() };

export default [
  { files: ['**/design/*.js'], ignores: ['**/anh-mon.js'], processor: classesInJs },
  { files: ['**/design/*.html', '**/design/*.js/*.html'], languageOptions: { parser: html }, plugins: { tailwind }, linterOptions: { reportUnusedDisableDirectives: 'error' },
    settings: { 'better-tailwindcss': { cwd: import.meta.dirname, entryPoint: 'lint.css', detectComponentClasses: true } },
    rules: {
      'tailwind/no-unknown-classes': 'error', 'tailwind/no-conflicting-classes': 'error', 'tailwind/no-duplicate-classes': 'error', 'tailwind/no-deprecated-classes': 'error',
      'tailwind/enforce-canonical-classes': 'error', 'tailwind/enforce-shorthand-classes': 'error', 'tailwind/enforce-consistent-important-position': 'error', 'tailwind/enforce-consistent-variable-syntax': 'error', 'tailwind/no-unnecessary-whitespace': 'error',
      'tailwind/no-restricted-classes': ['error', { restrict: [
        { pattern: '^(.*:)?-?(p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y|w|h|size|min-w|min-h|max-w|max-h|inset|inset-x|inset-y|top|right|bottom|left|translate-x|translate-y|basis|scroll-m[xytrbl]?|scroll-p[xytrbl]?)-(?!(0|0\\.5|1|1\\.5|2|2\\.5|3|3\\.5|[4-9]|1[0-246]|2[048]|3[26]|4[048]|5[26]|6[04]|72|80|96)$)\\d+(\\.\\d+)?$', message: 'Không phải bậc quen thuộc của thang khoảng cách' },
        { pattern: '^(.*:)?(-?z-(?!(0|10|20|30|40|50|auto)$)|duration-(?!(75|100|150|200|300)$)|delay-(?!(75|100|150|200|300)$)|scale(-[xy])?-(?!(0|50|75|90|95|100|105|110|125|150|none)$)|-?rotate-(?!(0|1|2|3|6|12|45|90|180|none)$)|border(-[xytrbl])?-(?!(0|2|4)$)(?=\\d)|stroke-(?!(1|2|3)$)(?=\\d)|leading-(?!(none|tight|snug|normal|relaxed|loose)$)|grid-cols-(?!([1-9]|1[0-2]|none|subgrid)$)|(w|h|basis)-(?!(1/2|[12]/3|[1-3]/4|[1-4]/5|[1-5]/6|([1-9]|1[01])/12)$)\\d+/|ease-in(-out)?$).*$', message: 'Không phải bậc quen thuộc của Tailwind' },
        { pattern: '^(.*:)?opacity-(?!\\d*[05]$)\\d+$', message: 'Độ mờ theo bậc 5' },
        { pattern: '^.*\\[.*\\].*$', message: 'Không dùng giá trị trong ngoặc vuông: chọn một bậc của Tailwind' },
        { pattern: `^(.*:)?(bg|text|border|ring|outline|fill|stroke|from|via|to|shadow|accent|caret|decoration|divide)-(${COLOR}-\\d+|black|white).*$`, message: 'Gọi vai trò màu (bg-primary, text-muted-foreground), không gọi thẳng màu' } ] }],
    } },
];
