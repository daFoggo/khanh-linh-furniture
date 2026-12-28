# Spec: mỗi spec phải nói đã xem thứ có sẵn nào

Status: lane M. Source: chủ dự án, 29/12/2026: "nhớ research xem framework hay stack, lib, skills trong dự án, document nào có hỗ trợ giải quyết vấn đề không". Record: none

## Requirements

1. Commit thêm một `spec.md` mà thiếu mục `## Thứ có sẵn đã xem`, hoặc mục đó trống, thì bị từ chối, ở máy và ở CI. Mục có chữ là được, kể cả "không có gì hợp". Proved by: `tooling/__tests__/check-sdlc.test.ts`.
2. Spec cũ không bị xét lại: chỉ xét ở commit thêm nó. Proved by: test đang có, "a new spec says where it differs".

## Thứ có sẵn đã xem

`tooling/check-sdlc.ts` đã đọc spec mới ở mỗi commit và ở CI, nên chỉ thêm một điều kiện vào đó. Mẫu spec của plugin sdlc không có mục này; sửa ở đó thì mọi repo khác cũng bị đòi, mà lời dặn là cho dự án này.

## Fresh read

Different from what the owner asked: máy chỉ thấy có mục đó, không biết việc tìm hiểu có thật hay không; người review vẫn phải đọc.
