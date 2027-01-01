# Dịch vụ tách nền ảnh (`CUTOUT_URL`)

Trang quản trị tách nền bằng cách gọi một dịch vụ HTTP rời nhận PNG đã cắt khung và trả PNG trong suốt. Cách này giữ image `apps/dashboard` nhẹ trên `node:26-alpine` (không cần `onnxruntime-node` hay 12 GB RAM).

Nếu để trống `CUTOUT_URL`, hai app vẫn chạy bình thường, endpoint `POST /dashboard/api/photo-cutout` trả `503 { code: "not_configured" }`, và luồng **Tải PNG tách sẵn** vẫn dùng được.

## Hợp đồng HTTP

- Request: `POST <CUTOUT_URL>`
  - `Content-Type: image/png`
  - `Authorization: Bearer <CUTOUT_TOKEN>` (chỉ gửi khi cấu hình `CUTOUT_TOKEN`)
  - Body: ảnh PNG đã tự xoay đúng chiều, cắt theo khung nhân viên kéo, tối đa `2048×2048` px
- Response thành công: `200`, body là ảnh PNG/WebP trong suốt (`<= 25 MB`)
- Dashboard từ chối redirect (`redirect: "error"`), giới hạn `45s` và tối đa `2` yêu cầu đồng thời.

> Khuyến nghị dùng `https://` khi `CUTOUT_URL` nằm ngoài mạng nội bộ để không gửi token và ảnh ở dạng rõ.

## Cách 1: Cloudflare Worker (`env.IMAGES` — BiRefNet, khuyên dùng)

Cloudflare Images chạy BiRefNet trong Worker với `5.000` lượt transform miễn phí/tháng (không tính phí Workers AI riêng, không lưu ảnh).

1. Đăng ký subdomain `workers.dev` miễn phí trên Cloudflare Dashboard (tài khoản chưa có subdomain sẽ gặp lỗi `10063`).
2. Tạo Worker mới với `cf init cutout-worker`, cấu hình `cloudflare.config.ts`:

```ts
import { bindings, defineConfig } from "cf/config"
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" }

export default defineConfig({
  worker: {
    name: "khanh-linh-cutout",
    compatibilityDate: "2026-12-17",
    entrypoint,
    env: {
      IMAGES: bindings.images({ dev: { remote: true } }),
    },
  },
})
```

3. Entrypoint (src/index.ts của Worker):

```ts
export default {
  async fetch(
    request: Request,
    env: { IMAGES: ImagesBinding; CUTOUT_TOKEN?: string }
  ): Promise<Response> {
    if (request.method !== "POST")
      return new Response("method not allowed", { status: 405 })
    if (
      env.CUTOUT_TOKEN &&
      request.headers.get("Authorization") !== `Bearer ${env.CUTOUT_TOKEN}`
    ) {
      return new Response("unauthorized", { status: 401 })
    }
    if (!request.body) return new Response("missing body", { status: 400 })
    const result = await env.IMAGES.input(request.body)
      .transform({ segment: "foreground" })
      .output({ format: "image/png" })
    return result.response()
  },
}
```

4. Đặt secret `CUTOUT_TOKEN`, triển khai bằng `cf deploy`, rồi điền `CUTOUT_URL` và `CUTOUT_TOKEN` vào môi trường của `dashboard`.

## Cách 2: Sidecar Node chạy trên PC (BiRefNet lite ONNX, offline)

Dùng cùng hợp đồng HTTP với `@huggingface/transformers` và `sharp` trên PC (cần tối thiểu ~12 GB RAM trống lúc xử lý, giấy phép BiRefNet là MIT):

- Đo trên 20 ảnh phòng `prototype/` (Windows 11, CPU, `dtype=fp32`, `Node 26.15.1`): tải model `8.5s`, trung bình `~6.5s/ảnh`, RAM đỉnh `12.17 GB`.
- Trên Windows, đặt thư mục cache của Transformers.js (thuộc tính `env` trong gói ngoài) sang đường dẫn ngắn (ví dụ C:/Users/<user>/.cache/hf) để tránh lỗi MAX_PATH của `onnxruntime-node`.
- Trỏ `CUTOUT_URL=http://<pc-ip>:8787` (chỉ mở trong mạng nội bộ) và cấu hình `CUTOUT_TOKEN`.
