# Review: mỗi spec phải nói đã xem thứ có sẵn nào

Status: closed
Base: `dc69bf2`
Snapshots: R1 `6a4ec70`, R2 `030703c`

## R1, full

0 Must, 1 Should, 1 Minor.

1. **Should, fixed**: commit mang bản sửa của kit về sẽ bị từ chối vì spec của kit không có mục này, mà `docs/kit.md` không nói phải làm gì. Đã ghi cách làm vào `docs/kit.md`. Không miễn cho commit của kit: người mang về vẫn nên xem ở đây có gì sẵn.
2. **Minor, fixed**: tiêu đề có dấu hai chấm mà bên dưới trống, và mục chỉ có chú thích HTML, đều lọt. Test thêm hai ca, thấy đỏ rồi mới sửa.

## R2, scoped

0 Must, 0 Should, 0 Minor. Both findings addressed.

## Proof

| Requirement | Result | Evidence                                                                                                                                    |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | `pnpm exec vp test run --dir tooling check-sdlc` on `030703c`: 59 passed, with the missing, empty, colon and comment cases refused          |
| 2           | PASS   | `pnpm exec vp test run --dir tooling check-sdlc`, 59 passed: "a new spec says where it differs" accepts a spec that the commit does not add |

## Broken once

| Test                                   | Taken out                                                                         | Red                                                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tooling/__tests__/check-sdlc.test.ts` | the new condition, before it was written; then the two cases of R1 before the fix | "a new spec says what already exists": no message came back; with the cases of R1 the empty section passed |
