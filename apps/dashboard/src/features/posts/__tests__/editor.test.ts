import { TableKit } from "@tiptap/extension-table"
import { Node } from "@tiptap/pm/model"
import { EditorState, TextSelection } from "@tiptap/pm/state"
import { addColumnAfter, addRowAfter, deleteRow } from "@tiptap/pm/tables"
import { sinkListItem } from "@tiptap/pm/schema-list"
import { getSchema } from "@tiptap/react"
import type { JSONContent } from "@tiptap/react"
import {
  maxPostCharacters,
  maxPostTableColumns,
  maxPostTableRows,
  measurePost,
  postContentSchema,
  postSchema,
} from "@workspace/db/post"
import { expect, test, vi } from "vite-plus/test"

import { toPostContent } from "../content"
import { postExtensions } from "../extensions"
import { listLevelsPlugin } from "../list-levels"
import { tableLimitsPlugin } from "../table"

vi.mock("../queries", () => ({}))

const schema = getSchema(postExtensions)
const text = (value: string): JSONContent => ({
  type: "paragraph",
  content: [{ type: "text", text: value }],
})
const list = (...items: JSONContent[][]): JSONContent => ({
  type: "bulletList",
  content: items.map((content) => ({ type: "listItem", content })),
})
const doc = (...content: JSONContent[]): JSONContent => ({
  type: "doc",
  content,
})

const stateOf = (content: JSONContent) =>
  EditorState.create({
    doc: Node.fromJSON(schema, content),
    plugins: [listLevelsPlugin()],
  })

function paste(content: JSONContent) {
  const state = stateOf(doc({ type: "paragraph" }))
  const pasted = Node.fromJSON(schema, content).content
  return state.apply(state.tr.replaceWith(0, state.doc.content.size, pasted))
}

const outline = (node: JSONContent, level = 0): string[] =>
  (node.content ?? []).flatMap((child) =>
    child.type === "paragraph"
      ? [`${level} ${child.content?.[0]?.text ?? ""}`]
      : outline(child, child.type === "listItem" ? level + 1 : level)
  )

test("the editor takes the blocks of a table beside its own", () => {
  const { nodes } = getSchema([...postExtensions, TableKit])
  expect(Object.keys(nodes)).toEqual(
    expect.arrayContaining(["table", "tableRow", "tableHeader", "tableCell"])
  )
})

test("a list of more than three levels keeps its lines and its order", () => {
  const state = paste(
    doc(
      list(
        [
          text("a"),
          list([
            text("b"),
            list([
              text("c"),
              list([text("d"), list([text("e")])], [text("f")]),
              text("g"),
              list([text("h")]),
              list([text("i")]),
            ]),
          ]),
        ],
        [text("k")]
      )
    )
  )
  state.doc.check()
  const saved = toPostContent(state.doc.toJSON())
  expect(postContentSchema.safeParse(saved).error).toBeUndefined()
  expect(outline(saved)).toEqual([
    "1 a",
    "2 b",
    "3 c",
    "3 d",
    "3 e",
    "3 f",
    "3 g",
    "3 h",
    "3 i",
    "1 k",
  ])
})

test("the Tab key does not open a fourth level", () => {
  const state = stateOf(
    doc(list([text("a"), list([text("b"), list([text("c")], [text("d")])])]))
  )
  let at = 0
  state.doc.descendants((node, place) => {
    if (node.text === "d") at = place
  })
  const inLast = state.apply(
    state.tr.setSelection(TextSelection.create(state.doc, at))
  )
  let next = inLast
  const { listItem } = schema.nodes
  const moved =
    listItem &&
    sinkListItem(listItem)(inLast, (tr) => {
      next = inLast.apply(tr)
    })
  expect(moved).toBe(true)
  expect(next.doc.eq(state.doc)).toBe(true)
})

test("what the editor makes is what the server takes", () => {
  const saved = toPostContent(
    doc(
      { type: "heading", attrs: { level: 2, extra: 1 } },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "a\u000bb",
            marks: [
              {
                type: "link",
                attrs: { href: "https://a.vn", target: "_blank", rel: "x" },
              },
            ],
          },
        ],
      },
      {
        type: "orderedList",
        attrs: { start: 99_999_999_999, type: "a" },
        content: [{ type: "listItem", content: [text("x")] }],
      },
      { type: "paragraph" }
    )
  )
  expect(saved).toEqual(
    doc(
      { type: "heading", attrs: { level: 2 } },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "a b",
            marks: [{ type: "link", attrs: { href: "https://a.vn" } }],
          },
        ],
      },
      {
        type: "orderedList",
        attrs: { start: 1 },
        content: [{ type: "listItem", content: [text("x")] }],
      }
    )
  )
  expect(postContentSchema.safeParse(saved).success).toBe(true)
  expect(toPostContent(saved)).toEqual(saved)
  expect(toPostContent(doc({ type: "paragraph" }))).toEqual(doc())
})

test("photos, cards and headings stay out of lists", () => {
  const item = schema.nodes["listItem"]
  for (const name of ["photo", "productCard", "heading"]) {
    const block = schema.nodes[name]
    expect(block && item?.contentMatch.matchType(block)).toBeNull()
  }
})

const table = (rows: number, columns: number): JSONContent => ({
  type: "table",
  content: Array.from({ length: rows }, (_row, place) => ({
    type: "tableRow",
    content: Array.from({ length: columns }, (_cell, column) => ({
      type: place === 0 ? "tableHeader" : "tableCell",
      content: [text(`${place}.${column}`)],
    })),
  })),
})
const inTable = (rows: number, columns: number) => {
  const state = EditorState.create({
    doc: Node.fromJSON(schema, doc(table(rows, columns))),
    plugins: [tableLimitsPlugin()],
  })
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, 4)))
}
type Change = typeof addRowAfter
const sizeOf = (content: JSONContent) => [
  content.content?.[0]?.content?.length,
  content.content?.[0]?.content?.[0]?.content?.length,
]
const after = (state: EditorState, change: Change) => {
  let next = state
  change(state, (tr) => {
    next = state.apply(tr)
  })
  return toPostContent(next.doc.toJSON())
}

test("a table is saved without the sizes of the editor, and its first row names the columns", () => {
  expect(after(inTable(3, 2), () => true)).toEqual(doc(table(3, 2)))
  const shorter = after(inTable(3, 2), deleteRow)
  expect(shorter.content?.[0]?.content?.map((row) => row.content)).toEqual(
    ["tableHeader", "tableCell"].map((type, place) =>
      [0, 1].map((column) => ({
        type,
        content: [text(`${place + 1}.${column}`)],
      }))
    )
  )
  expect(postContentSchema.safeParse(shorter).success).toBe(true)
})

test("a table grows up to its limits and no further", () => {
  const [rows, columns] = [maxPostTableRows, maxPostTableColumns]
  expect(sizeOf(after(inTable(rows - 1, 2), addRowAfter))).toEqual([rows, 2])
  expect(sizeOf(after(inTable(rows, 2), addRowAfter))).toEqual([rows, 2])
  expect(sizeOf(after(inTable(2, columns - 1), addColumnAfter))).toEqual([
    2,
    columns,
  ])
  expect(sizeOf(after(inTable(2, columns), addColumnAfter))).toEqual([
    2,
    columns,
  ])
})

test("a cell holds lines of text and nothing else", () => {
  for (const name of ["tableCell", "tableHeader"]) {
    const match = schema.nodes[name]?.contentMatch
    const fitting = Object.values(schema.nodes).filter((block) =>
      match?.matchType(block)
    )
    expect(fitting.map((block) => block.name)).toEqual(["paragraph"])
  }
})

test("only the agreed blocks and marks exist", () => {
  expect(Object.keys(schema.nodes).toSorted()).toEqual([
    "bulletList",
    "doc",
    "hardBreak",
    "heading",
    "listItem",
    "orderedList",
    "paragraph",
    "photo",
    "productCard",
    "table",
    "tableCell",
    "tableHeader",
    "tableRow",
    "text",
  ])
  expect(Object.keys(schema.marks).toSorted()).toEqual([
    "bold",
    "italic",
    "link",
  ])
})

test("an article of 100,000 Vietnamese characters and 200 links fits under 2 MB", () => {
  const paragraphs = 200
  const linkText = "xem thêm sofa"
  const spacerLength = maxPostCharacters / paragraphs - linkText.length
  const unit = "Ghế gỗ sồi "
  const spacer = unit
    .repeat(Math.ceil(spacerLength / unit.length))
    .slice(0, spacerLength)
  const content = doc(
    ...Array.from({ length: paragraphs }, (_, index) => ({
      type: "paragraph",
      content: [
        { type: "text", text: spacer },
        {
          type: "text",
          text: linkText,
          marks: [
            {
              type: "link",
              attrs: {
                href: `https://khanhlinh.vn/san-pham/sofa-mau-${index}`,
              },
            },
          ],
        },
      ],
    }))
  )
  const post = {
    slug: "bai-viet-dai",
    title: "Bài viết dài",
    summary: "Tóm tắt bài viết dài.",
    cover: null,
    content,
  }
  const parsed = postSchema.safeParse(post)
  expect(parsed.success).toBe(true)
  expect(measurePost(post.content).characters).toBe(maxPostCharacters)
  expect(
    Buffer.byteLength(JSON.stringify({ data: { post, publish: true } }), "utf8")
  ).toBeLessThan(2 * 1024 * 1024)
})
