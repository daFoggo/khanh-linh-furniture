import type { Node } from "@tiptap/pm/model"
import { Fragment, Slice } from "@tiptap/pm/model"
import { Plugin } from "@tiptap/pm/state"
import type { Transaction } from "@tiptap/pm/state"
import { ReplaceAroundStep } from "@tiptap/pm/transform"
import { Extension } from "@tiptap/react"
import { maxPostListLevels } from "@workspace/db/post"

function findDeepLists(parent: Node, start = 0, level = 1): number[] {
  const found: number[] = []
  parent.forEach((child, offset) => {
    if (child.isTextblock || child.isLeaf) return
    const at = start + offset
    const isList = child.type.name !== "listItem"
    if (isList && level > maxPostListLevels) found.push(at)
    found.push(...findDeepLists(child, at + 1, isList ? level : level + 1))
  })
  return found
}

function moveItemsOut(tr: Transaction, at: number) {
  const place = tr.doc.resolve(at)
  const size = place.nodeAfter?.nodeSize ?? 0
  const end = at + size
  if (place.index() < place.parent.childCount - 1) tr.split(end)
  tr.step(
    new ReplaceAroundStep(
      at,
      end + 1,
      at + 1,
      end - 1,
      new Slice(Fragment.from(place.parent.type.create()), 1, 0),
      1
    )
  )
}

export const listLevelsPlugin = () =>
  new Plugin({
    filterTransaction: (tr, state) =>
      !tr.docChanged ||
      tr.doc.textContent !== state.doc.textContent ||
      findDeepLists(tr.doc).length === 0,
    appendTransaction: (transactions, _before, state) => {
      if (!transactions.some((tr) => tr.docChanged)) return null
      const deep = findDeepLists(state.doc)
      if (deep.length === 0) return null
      const { tr } = state
      for (const at of deep.toReversed()) moveItemsOut(tr, at)
      return tr
    },
  })

export const ListLevels = Extension.create({
  name: "listLevels",
  addProseMirrorPlugins: () => [listLevelsPlugin()],
})
