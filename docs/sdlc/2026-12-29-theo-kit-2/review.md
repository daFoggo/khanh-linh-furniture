# Mang đợt mới của kit về: review

Status: open. Base: `5121eb6`. Nhiều nhất ba vòng: R1 đọc cả thay đổi, tối đa hai vòng sau chỉ đọc phần sửa. Viết: Claude Opus 5.6, tiếp phần dở của hai agent trước. Soát: chưa có.

## Findings

Chưa có: chờ người soát.

## Proof

Chờ lượt kiểm.

## Broken once

| Test                                                                                | Đã phá                                                                                | Đỏ                                                                                                                         |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/layout-shift.spec.ts`, chiều dọc: limit 4, healthy 0, broken 20       | câu cũ ở trang Câu hỏi; rồi, lần khác, cả trang bị đẩy xuống 40 px sau khi tải 150 ms | câu cũ: `/dashboard/faqs` ở 390 px dời 20 px. Bị đẩy: cả bảy lượt mở ở hai cỡ, 20 px (trang có nội dung ở giữa) hoặc 40 px |
| `apps/web/e2e/layout-shift.spec.ts`, chiều ngang: limit 30, healthy 11.1, broken 48 | cả trang bị đẩy sang 96 px sau khi tải 150 ms                                         | cả bảy lượt mở ở hai cỡ, 48 hoặc 96 px. Số lành đo với 12 người và 12 câu hỏi thêm vào, trên Windows và Linux              |
| `tooling/__tests__/check-sdlc.test.ts`                                              | bỏ lời gọi `limitProblems`, rồi `quoteProblems`, trong `tooling/check-sdlc.ts`        | năm ca của "a limit", hai ca của "a cited doc in a spec", và ca "a part of a change has a review of its own"               |
| `tooling/__tests__/docs-links.test.ts`                                              | thêm "Measure radii, contrast and widths." vào `docs/ui.md`                           | "no sentence of five words or more repeats across guides and skills"                                                       |
| `tooling/__tests__/skills.test.ts`                                                  | đổi liên kết của `ui-research` thành junction                                         | "Claude Code reads every skill through a relative link", nêu tên `ui-research`                                             |
| `tooling/__tests__/lint-prototype.test.ts`                                          | tắt `prototype/no-import` trong `vite.config.ts`                                      | cả tám chỗ bị cấm                                                                                                          |
| `tooling/__tests__/lint-classes.test.ts`                                            | tắt `tailwind/no-unknown-classes` trong `vite.config.ts`                              | cả ba chỗ                                                                                                                  |

Ngoài test:

- Test lint bị dừng (`taskkill /T /F`) khi đủ 12 mẫu thử trên đĩa: git status không đổi, không mẫu nào trong mã nguồn, `pnpm knip` và `vp check` vẫn 0. Trước đây lượt dừng để lại 12 tệp.
- `openAs` cũ: 2 trên 14 lượt trên Linux hỏng vì thấy hai nút menu. Bản mới: 18 trên 18.
