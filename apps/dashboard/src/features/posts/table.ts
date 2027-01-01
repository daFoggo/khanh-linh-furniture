import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table"
import type { Node } from "@tiptap/pm/model"
import { Plugin } from "@tiptap/pm/state"
import { Extension } from "@tiptap/react"
import type { Editor } from "@tiptap/react"
import { maxPostTableColumns, maxPostTableRows } from "@workspace/db/post"

function countTooBig(doc: Node) {
  let count = 0
  doc.forEach((block) => {
    if (block.type.name !== "table") return
    count += Math.max(0, block.childCount - maxPostTableRows)
    block.forEach((row) => {
      count += Math.max(0, row.childCount - maxPostTableColumns)
    })
  })
  return count
}

declare module "@tiptap/react" {
  interface EditorEvents {
    tableFull: undefined
  }
}

export const tableLimitsPlugin = (onRefuse?: () => void) =>
  new Plugin({
    filterTransaction: (tr, state) => {
      const fits =
        !tr.docChanged || countTooBig(tr.doc) <= countTooBig(state.doc)
      if (!fits) onRefuse?.()
      return fits
    },
  })

const cell = { content: "paragraph+" }

export const tableExtensions = [
  Table,
  TableRow.extend({ content: "(tableCell | tableHeader)+" }),
  TableHeader.extend(cell),
  TableCell.extend(cell),
  Extension.create({
    name: "tableLimits",
    addProseMirrorPlugins() {
      return [
        tableLimitsPlugin(() => {
          this.editor.emit("tableFull", undefined)
        }),
      ]
    },
  }),
]

export const newTable = {
  type: "table",
  content: ["tableHeader", "tableCell", "tableCell"].map((type) => ({
    type: "tableRow",
    content: [1, 2, 3].map(() => ({ type, content: [{ type: "paragraph" }] })),
  })),
}

export function readTableSize(editor: Editor) {
  const { $from } = editor.state.selection
  const table = $from.depth > 0 ? $from.node(1) : undefined
  return table?.type.name === "table"
    ? { rows: table.childCount, columns: table.firstChild?.childCount ?? 0 }
    : undefined
}
