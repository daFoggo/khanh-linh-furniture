import { expect, test } from "vite-plus/test"

import { isSafeHref } from "../href.ts"
import {
  maxPostBlocks,
  maxPostCards,
  maxPostCharacters,
  maxPostTableColumns,
  maxPostTableRows,
  measurePost,
  postContentSchema,
  postSchema,
  publishProblem,
} from "../post.ts"
import { samplePost } from "./sample.ts"

const photoId = "a".repeat(32)
const text = (value: string, ...marks: object[]) => ({
  type: "text",
  text: value,
  ...(marks.length > 0 && { marks }),
})
const paragraph = (...content: object[]) => ({ type: "paragraph", content })
const list = (...content: object[]) => ({
  type: "bulletList",
  content: [{ type: "listItem", content }],
})
const card = { type: "productCard", attrs: { productId: 1 } }
const photo = { type: "photo", attrs: { photoId, alt: "Ảnh" } }
const cell = (type: string, ...content: object[]) => ({ type, content })
const table = (rows: number, columns: number, filled = paragraph()) => ({
  type: "table",
  content: Array.from({ length: rows }, (_row, place) => ({
    type: "tableRow",
    content: Array.from({ length: columns }, () =>
      cell(place === 0 ? "tableHeader" : "tableCell", filled)
    ),
  })),
})
const tableOf = (...rows: object[][]) => ({
  type: "table",
  content: rows.map((content) => ({ type: "tableRow", content })),
})
const head = cell("tableHeader", paragraph(text("Cỡ")))
const body = cell("tableCell", paragraph(text("120 cm")))
const doc = (...content: unknown[]) => ({ type: "doc", content })
const accepts = (...content: unknown[]) =>
  postContentSchema.safeParse(doc(...content)).success
const codeOf = (...content: unknown[]) =>
  postContentSchema
    .safeParse(doc(...content))
    .error?.issues.map((issue) => "params" in issue && issue.params)

test("every allowed block and mark is accepted and comes back unchanged", () => {
  const full = doc(
    { type: "paragraph" },
    { type: "heading", attrs: { level: 2 }, content: [text("Hai")] },
    { type: "heading", attrs: { level: 3 } },
    paragraph(
      text(" đậm ", { type: "bold" }, { type: "italic" }),
      { type: "hardBreak" },
      { type: "hardBreak", marks: [{ type: "bold" }] },
      text("nối", { type: "link", attrs: { href: "/san-pham" } })
    ),
    {
      type: "orderedList",
      attrs: { start: 4 },
      content: [
        { type: "listItem", content: [paragraph(text("một"))] },
        {
          type: "listItem",
          content: [paragraph(), list(paragraph(), list(paragraph()))],
        },
      ],
    },
    photo,
    card,
    tableOf(
      [head, head],
      [body, cell("tableCell", { type: "paragraph" }, paragraph(text("a")))]
    )
  )
  expect(postContentSchema.parse(full)).toEqual(full)
})

const mark = (value: object) => paragraph(text("a", value))
test.each<[string, unknown]>([
  ["an unknown block", { type: "blockquote", content: [paragraph()] }],
  ["raw html", { type: "html", attrs: { html: "<script>" } }],
  ["a block without a type", { content: [] }],
  ["null", null],
  ["an unknown key", { type: "paragraph", html: "<b>" }],
  ["an attribute of a paragraph", { type: "paragraph", attrs: { class: "x" } }],
  ["heading 1", { type: "heading", attrs: { level: 1 } }],
  ["heading 4", { type: "heading", attrs: { level: 4 } }],
  ["a heading id", { type: "heading", attrs: { level: 2, id: "x" } }],
  ["an unknown mark", mark({ type: "underline" })],
  ["an attribute of bold", mark({ type: "bold", attrs: { style: "x" } })],
  ["a link target", mark({ type: "link", attrs: { href: "/", target: "_x" } })],
  ["a link without an address", mark({ type: "link" })],
  [
    "a bad link",
    mark({ type: "link", attrs: { href: "javascript:alert(1)" } }),
  ],
  ["a mark twice", paragraph(text("a", { type: "bold" }, { type: "bold" }))],
  ["an empty text", paragraph(text(""))],
  ["a null character", paragraph(text("a\0b"))],
  ["half a character", paragraph(text("a\uD800b"))],
  ["text outside a block", text("a")],
  ["a paragraph in a paragraph", paragraph(paragraph())],
  ["a photo in a paragraph", paragraph(photo)],
  ["a photo in a list", list(paragraph(), photo)],
  ["a card in a list", list(paragraph(), card)],
  ["a heading in a list", list({ type: "heading", attrs: { level: 2 } })],
  [
    "a paragraph straight in a list",
    { type: "bulletList", content: [paragraph()] },
  ],
  ["an empty list", { type: "bulletList", content: [] }],
  ["an empty list item", list()],
  [
    "an attribute of a bullet list",
    { ...list(paragraph()), attrs: { start: 1 } },
  ],
  [
    "the type of a list",
    {
      ...list(paragraph()),
      type: "orderedList",
      attrs: { start: 1, type: "a" },
    },
  ],
  [
    "a photo by address",
    { type: "photo", attrs: { src: "https://x.vn/a.png" } },
  ],
  [
    "a photo with an odd id",
    { type: "photo", attrs: { photoId: "../x", alt: "a" } },
  ],
  ["a photo without words", { type: "photo", attrs: { photoId, alt: " " } }],
  [
    "a card with a price",
    { type: "productCard", attrs: { productId: 1, price: 1 } },
  ],
  ["a card of product 0", { type: "productCard", attrs: { productId: 0 } }],
  ["a table without rows", tableOf()],
  ["a row without cells", tableOf([])],
  ["rows of different lengths", tableOf([head, head], [body])],
  ["a longer row below", tableOf([head], [body, body])],
  ["a table without a header row", tableOf([body], [body])],
  ["a header row that is mixed", tableOf([head, body])],
  ["a header below the first row", tableOf([head, head], [head, body])],
  ["7 columns", table(2, 7)],
  ["51 rows", table(51, 2)],
  ["a cell without a paragraph", tableOf([cell("tableHeader")])],
  ["a list in a cell", tableOf([cell("tableHeader", list(paragraph()))])],
  ["a photo in a cell", tableOf([cell("tableHeader", photo)])],
  ["a table in a cell", tableOf([cell("tableHeader", table(1, 1))])],
  ["a merged cell", tableOf([{ ...head, attrs: { colspan: 2 } }])],
  ["an attribute of a table", { ...table(1, 1), attrs: { class: "x" } }],
  ["a table in a list", list(paragraph(), table(1, 1))],
  ["a row outside a table", { type: "tableRow", content: [head] }],
  ["a list on level 4", list(list(list(list(paragraph()))))],
])("%s is refused", (_, block) => {
  expect(accepts(paragraph())).toBe(true)
  expect(accepts(block)).toBe(false)
})

test("the document itself is strict", () => {
  for (const content of [
    null,
    "x",
    [],
    {},
    { type: "doc" },
    { ...doc(), x: 1 },
  ])
    expect(postContentSchema.safeParse(content).success).toBe(false)
})

const many = (count: number, block: object) =>
  Array.from({ length: count }, () => block)
test("the limits hold exactly, and each has its code", () => {
  expect(accepts(...many(maxPostBlocks, paragraph()))).toBe(true)
  expect(codeOf(...many(maxPostBlocks + 1, paragraph()))).toEqual([
    { code: "too-many-blocks" },
  ])
  expect(accepts(...many(maxPostCards, card))).toBe(true)
  expect(codeOf(...many(maxPostCards + 1, card))).toEqual([
    { code: "too-many-cards" },
  ])
  const full = text("a".repeat(maxPostCharacters))
  expect(accepts(paragraph(full))).toBe(true)
  const tooLong = [{ code: "too-many-characters" }]
  expect(codeOf(paragraph(full, text("b")))).toEqual(tooLong)
  expect(codeOf(paragraph(full, { type: "hardBreak" }))).toEqual(tooLong)
  expect(
    measurePost(
      doc(paragraph(text("ab"), { type: "hardBreak" }), list(paragraph()), card)
    )
  ).toEqual({ blocks: 5, characters: 3, cards: 1 })
})

test("a table counts as one block and its rows, and its cells have their own limit", () => {
  const biggest = table(maxPostTableRows, maxPostTableColumns)
  expect([maxPostTableRows, maxPostTableColumns]).toEqual([50, 6])
  expect(accepts(biggest)).toBe(true)
  expect(measurePost(doc(biggest))).toEqual({
    blocks: 51,
    characters: 0,
    cards: 0,
  })
  expect(accepts(...many(9, biggest), ...many(41, paragraph()))).toBe(true)
  expect(codeOf(...many(9, biggest), ...many(42, paragraph()))).toEqual([
    { code: "too-many-blocks" },
  ])
  const words = tableOf([
    cell("tableHeader", paragraph(text("ab")), paragraph(text("c")), photo),
  ])
  expect(measurePost(doc(words))).toMatchObject({ blocks: 4, characters: 3 })
  expect(
    accepts(tableOf([cell("tableHeader", ...many(500, paragraph()))]))
  ).toBe(false)
})

test("very deep, very wide and repeated content is refused without harm", () => {
  let deep: object = paragraph()
  for (let level = 0; level < 200_000; level += 1) deep = list(deep)
  expect(accepts(deep)).toBe(false)

  let short: object = paragraph()
  for (let level = 0; level < 200; level += 1) short = list(short)
  expect(accepts(short)).toBe(false)

  const wide = Array.from({ length: 1_000_000 }, () => null)
  expect(
    postContentSchema.safeParse({ type: "doc", content: wide }).success
  ).toBe(false)
  expect(accepts({ type: "text", text: { toString: null } })).toBe(false)

  let bomb: object = paragraph()
  for (let level = 0; level < 30; level += 1)
    bomb = { type: "bulletList", content: Array(1000).fill(bomb) }
  expect(accepts(bomb)).toBe(false)
})

test("text behind the cells of many tables still counts", () => {
  const letter = { type: "text", text: "a" }
  const row = (type: string, last: object[] = [letter]) => ({
    type: "tableRow",
    content: Array.from({ length: 6 }, (_, place) => ({
      type,
      content: [{ type: "paragraph", content: place === 5 ? last : [letter] }],
    })),
  })
  const fullTable = (last?: object[]) => ({
    type: "table",
    content: [
      row("tableHeader"),
      ...Array.from({ length: 48 }, () => row("tableCell")),
      row("tableCell", last),
    ],
  })
  const hidden = [
    ...Array.from({ length: 98_500 }, () => letter),
    { type: "text", text: "a".repeat(3_000_000) },
  ]
  const content = [
    ...Array.from({ length: 8 }, () => fullTable()),
    fullTable(hidden),
  ]
  expect(postContentSchema.safeParse({ type: "doc", content }).success).toBe(
    false
  )
  expect(
    postContentSchema.safeParse({ type: "doc", content: [fullTable()] }).success
  ).toBe(true)
})

test.each([
  "https://khanhlinh.vn",
  "HTTPS://khanhlinh.vn/a?b=c#d",
  "tel:+84912345678",
  "mailto:shop@khanhlinh.vn?subject=Sofa",
  "/",
  "/san-pham/sofa-an?mau=1#anh",
  "/%2F%2Fevil.vn",
  "/tim?u=https://evil.vn//x",
])("the link %j is accepted", (href) => {
  expect(isSafeHref(href)).toBe(true)
})

test.each([
  "",
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  " javascript:alert(1)",
  "\u0001javascript:alert(1)",
  "java\tscript:alert(1)",
  "java\nscript:alert(1)",
  "javascript&colon;alert(1)",
  "&#106;avascript:alert(1)",
  "%6Aavascript:alert(1)",
  "java%0ascript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:x",
  "blob:https://x.vn/1",
  "file:///etc/passwd",
  "http://khanhlinh.vn",
  "//evil.vn",
  "///evil.vn",
  "/\\evil.vn",
  "\\\\evil.vn",
  "/\t/evil.vn",
  "/\n/evil.vn",
  "/\r/evil.vn",
  "\t//evil.vn",
  "/.//evil.vn",
  "/a/..//evil.vn",
  "/%2e//evil.vn",
  "/a b",
  "/a ",
  " /a",
  "/a\u00A0b",
  "/a\u2028b",
  "/a\u0000b",
  "/a\u007Fb",
  "/a\u0085b",
  "/a\u200Bb",
  "/a\u202Eb",
  "/a\uD800b",
  "https:evil.vn",
  "https:/evil.vn",
  "https:///evil.vn",
  "https://",
  "https://[",
  "https://a\\b",
  "tel:",
  "tel:0912 345 678",
  "mailto:",
  "san-pham",
  "./san-pham",
  "#anh",
  "?a=1",
  `/${"a".repeat(2000)}`,
])("the link %j is refused", (href) => {
  expect(isSafeHref(href)).toBe(false)
  expect(accepts(mark({ type: "link", attrs: { href } }))).toBe(false)
})

test("the writer of an article is optional, and short", () => {
  expect(postSchema.parse(samplePost)).toEqual(samplePost)
  const written = { authorName: " Lan ", authorNote: " Thợ mộc " }
  expect(postSchema.parse({ ...samplePost, ...written })).toMatchObject({
    authorName: "Lan",
    authorNote: "Thợ mộc",
  })
  for (const change of [
    { authorName: "a".repeat(81) },
    { authorName: "a\nb" },
    { authorNote: "a".repeat(301) },
    { authorNote: 1 },
  ])
    expect(postSchema.safeParse({ ...samplePost, ...change }).success).toBe(
      false
    )
})

test("a draft needs a title and an address, a published post needs the rest", () => {
  const draft = { ...samplePost, summary: "", cover: null, content: doc() }
  expect(postSchema.parse(draft)).toEqual(draft)
  for (const change of [
    { title: " " },
    { slug: "Bài viết" },
    { slug: "a".repeat(201) },
    { content: undefined },
    { summary: "a".repeat(501) },
  ])
    expect(postSchema.safeParse({ ...draft, ...change }).success).toBe(false)

  expect(publishProblem(samplePost)).toBeUndefined()
  expect(publishProblem({ ...samplePost, cover: null })).toBe("no-cover")
  expect(publishProblem({ ...samplePost, summary: " " })).toBe("no-summary")
  const withContent = (...content: unknown[]) =>
    publishProblem({
      ...samplePost,
      content: postContentSchema.parse(doc(...content)),
    })
  expect(withContent()).toBe("no-content")
  expect(
    withContent(
      paragraph(text(" \u00A0"), { type: "hardBreak" }),
      list(paragraph())
    )
  ).toBe("no-content")
  expect(withContent(list(paragraph(text("a"))))).toBeUndefined()
  expect(withContent(photo)).toBeUndefined()
  expect(withContent(card)).toBeUndefined()
  expect(withContent(table(2, 2))).toBe("no-content")
  expect(withContent(tableOf([head]))).toBeUndefined()
})
