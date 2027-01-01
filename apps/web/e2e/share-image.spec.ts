import { expect, test } from "@playwright/test"
import type { APIRequestContext } from "@playwright/test"

import { hidden, sofa } from "./helpers/products"
import { draft, draftArticle, hiddenArticle, stools } from "./helpers/shop"

const folder = "/anh/chia-se"
const old = (kind: string, slug: string) =>
  `${folder}/${kind}/${slug}-00000000.jpg`
const ask = (request: APIRequestContext, path: string) =>
  request.get(path, { maxRedirects: 0 })

test("an old address leads to the image of today, which is kept for a year", async ({
  request,
}) => {
  const moved = await ask(request, old("san-pham", sofa))
  expect(moved.status()).toBe(302)
  expect(moved.headers()["cache-control"]).toBe("no-store")
  const path = moved.headers().location ?? ""
  expect(path).toMatch(
    /^\/anh\/chia-se\/san-pham\/sofa-nhieu-co-[0-9a-f]{8}\.jpg$/
  )

  const image = await ask(request, path)
  expect(image.status()).toBe(200)
  expect(image.headers()).toMatchObject({
    "content-type": "image/jpeg",
    "cache-control": "public, max-age=31536000, immutable",
  })
  const again = await ask(request, path)
  expect((await again.body()).equals(await image.body())).toBe(true)
  const asked = await request.head(path)
  expect(asked.status()).toBe(200)
  expect(asked.headers()["content-type"]).toBe("image/jpeg")
  expect((await ask(request, `${path}?v=1`)).status()).toBe(404)
})

for (const path of [
  old("san-pham", "khong-co"),
  old("san-pham", hidden),
  old("san-pham", draft),
  old("danh-muc", "khong-co"),
  old("danh-muc", "ban-chay"),
  old("theo-phong", "khong-co"),
  old("bai-viet", draftArticle),
  old("bai-viet", hiddenArticle),
  old("showroom", "ha-noi"),
  `${folder}/san-pham/${sofa}.jpg`,
  `${folder}/san-pham/${sofa}-00000000.png`,
]) {
  test(`${path} is not an image`, async ({ request }) => {
    expect((await ask(request, path)).status()).toBe(404)
  })
}

test("a crowd gets images or a short refusal that nobody keeps, and the shop stays up", async ({
  request,
}) => {
  const paths = await Promise.all(
    stools.map(async ({ slug }) => {
      const moved = await ask(request, old("san-pham", slug))
      return moved.headers().location ?? ""
    })
  )
  const answers = await Promise.all(paths.map((path) => ask(request, path)))
  const refused = answers.filter((answer) => answer.status() !== 200)
  for (const answer of refused) {
    expect(answer.status()).toBe(503)
    expect(answer.headers()["cache-control"]).toBe("no-store")
  }
  expect(refused.length).toBeLessThan(answers.length)
  const [first = ""] = paths
  expect((await ask(request, first)).status()).toBe(200)
  expect((await request.get("/api/health")).status()).toBe(200)
})
