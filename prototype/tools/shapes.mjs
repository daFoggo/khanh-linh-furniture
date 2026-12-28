// Sinh design/shapes/shapes.css. Toạ độ gốc: MaterialShapes.kt, AndroidX (Apache 2.0).
// Mọi shape có cùng N điểm, lấy theo góc từ đỉnh, nên clip-path chuyển mượt từ shape này sang shape khác.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert';
const N = 120, C = 0.5, rad = d => d * Math.PI / 180;

const star = (n, inner, r, turn = -90) => Array.from({ length: n * 2 }, (_, i) => {
  const a = rad(turn + i * 180 / n), d = i % 2 ? inner : 1;
  return [Math.cos(a) * d, Math.sin(a) * d, r];
});
const repeat = (pts, reps, mirror) => {
  const ang = pts.map(p => Math.atan2(p[1] - C, p[0] - C)), dist = pts.map(p => Math.hypot(p[0] - C, p[1] - C));
  const n = mirror ? reps * 2 : reps, sec = 2 * Math.PI / n, out = [];
  for (let k = 0; k < n; k++) for (let j = 0; j < pts.length; j++) {
    const flip = mirror && k % 2, i = flip ? pts.length - 1 - j : j;
    if (flip && !i) continue;
    const a = sec * k + (flip ? sec - ang[i] + 2 * ang[0] : ang[i]);
    out.push([Math.cos(a) * dist[i] + C, Math.sin(a) * dist[i] + C, pts[i][2] ?? 0]);
  }
  return out;
};
const SHAPES = {
  square: [[0, 0, .3], [1, 0, .3], [1, 1, .3], [0, 1, .3]],
  circle: star(5, 1, 9),
  cookie4: repeat([[1.237, 1.236, .258], [.5, .918, .233]], 4),
  cookie6: repeat([[.723, .884, .394], [.5, 1.099, .398]], 6),
  cookie9: star(9, .8, .5),
  cookie12: star(12, .8, .5),
  sunny: star(8, .8, .15),
  clover: repeat([[.5, .074], [.725, -.099, .476]], 4, true),
  flower: repeat([[.5, .036], [.758, -.101, .209]], 8), // clover8 của Google: cánh đầy hơn "Flower"
  pentagon: repeat([[.5, -.009, .172], [1.03, .365, .164], [.828, .97, .169]], 1, true),
  gem: repeat([[.499, 1.023, .241], [-.005, .792, .208], [.073, .258, .228], [.433, 0, .491]], 1, true),
};

// Bo từng góc bằng cung tròn; góc nào thiếu cạnh thì giảm bán kính. shortcut: bỏ "smoothing" của Google, mắt thường khó thấy.
const round = v => {
  const L = v.length, info = v.map((p, i) => {
    const a = v[(i + L - 1) % L], b = v[(i + 1) % L];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], w = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1]))) / 2;
    return { p, u, w, lb, half, cut: p[2] / Math.tan(half) };
  });
  const fit = info.map((c, i) => Math.min(1, c.lb / (c.cut + info[(i + 1) % L].cut || 1)));
  return info.flatMap(({ p, u, w, half, cut }, i) => {
    cut *= Math.min(fit[i], fit[(i + L - 1) % L]);
    if (cut < 1e-6) return [[p[0], p[1]]];
    const r = cut * Math.tan(half), m = [u[0] + w[0], u[1] + w[1]], ml = Math.hypot(...m) || 1, h = r / Math.sin(half);
    const c = [p[0] + m[0] / ml * h, p[1] + m[1] / ml * h];
    const s = Math.atan2(p[1] + u[1] * cut - c[1], p[0] + u[0] * cut - c[0]);
    let d = Math.atan2(p[1] + w[1] * cut - c[1], p[0] + w[0] * cut - c[0]) - s;
    if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    return Array.from({ length: 25 }, (_, k) => [c[0] + r * Math.cos(s + d * k / 24), c[1] + r * Math.sin(s + d * k / 24)]);
  });
};
const sample = pts => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = Math.max(w, h);
  const q = pts.map(p => [(p[0] - x0 - w / 2) / s, (p[1] - y0 - h / 2) / s]);
  return Array.from({ length: N }, (_, k) => {
    const a = rad(-90 + k * 360 / N), dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    q.forEach((A, i) => {
      const B = q[(i + 1) % q.length], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) return;
      const t = (A[0] * ey - A[1] * ex) / den, z = (A[0] * dy - A[1] * dx) / den;
      if (t > best && z >= -1e-9 && z <= 1 + 1e-9) best = t;
    });
    return [50 + 100 * best * dx, 50 + 100 * best * dy];
  });
};
let css = `/* Sinh bởi tools/shapes.mjs, đừng sửa tay. Toạ độ: MaterialShapes.kt, Android Open Source Project, Apache License 2.0. */\n:root {\n`;
for (const [name, v] of Object.entries(SHAPES)) {
  const p = sample(round(v));
  assert(p.length === N && p.flat().every(n => n > -.1 && n < 100.1) && p.every(([x, y]) => Math.hypot(x - 50, y - 50) > 25), name);
  css += `  --s-${name}: polygon(${p.map(([x, y]) => `${+x.toFixed(1)}% ${+y.toFixed(1)}%`).join(', ')});\n`;
}
writeFileSync('design/shapes/shapes.css', css + '}\n');
console.log(Object.keys(SHAPES).join(' '), css.length + ' byte');
