# Review: form mở trong ngăn kéo

Status: open. Base: `6f33404`.

Look chosen: existing pattern, the kit's drawer (`8358acb`), in the look without borders.

## Broken once

| Test                                 | Taken out or put in                                               | What turned red                                                                                             |
| ------------------------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/drawer.spec.ts` | bỏ `cancel()` của mẫu; đổi ngăn bên trái sang phải; bo cả bốn góc | 6 trong 7 test Chromium: giữ ngăn, ngăn bên trái, bốn cỡ góc. Test vuốt để đóng thì xanh, đúng như phải thế |
