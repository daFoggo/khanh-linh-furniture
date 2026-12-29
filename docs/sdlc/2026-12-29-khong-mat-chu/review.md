# Không làm mất chữ đang gõ: review

Status: open. Base: `46a6c1e`. Nhiều nhất ba vòng.

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại. Cả các test này cũng đã xanh trên mã đúng.

| Test                                      | Đã phá                  | Đỏ                  |
| ----------------------------------------- | ----------------------- | ------------------- |
| `packages/db/src/__tests__/users.test.ts` | bỏ `collate "vi-x-icu"` | thứ tự của Postgres |
