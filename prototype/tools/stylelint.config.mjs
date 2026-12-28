// pnpm lint: CSS nguồn không có màu, hàm hay lệnh ngoài chuẩn. Bậc nào của thang được dùng thì test-design.mjs kiểm.
// Stylelint chưa hiểu --spacing() và theme(), nên cú pháp giá trị soát trên bản dựng, là CSS thật mà trình duyệt đọc
export default {
  extends: 'stylelint-config-recommended', reportNeedlessDisables: true,
  rules: { 'no-descending-specificity': null, 'no-duplicate-selectors': null },
  overrides: [
    { files: ['../design/src/*.css'], rules: {
      'declaration-property-value-no-unknown': null, 'media-query-no-invalid': null,
      'at-rule-no-unknown': [true, { ignoreAtRules: ['theme', 'source', 'variant'] }], 'at-rule-disallowed-list': ['apply', 'config', 'plugin', 'tailwind'],
      'color-no-hex': true, 'color-named': 'never', 'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'] } },
    { files: ['../design/css/*.css'], rules: { 'no-invalid-position-at-import-rule': null, 'declaration-property-value-keyword-no-deprecated': null } },
  ],
};
