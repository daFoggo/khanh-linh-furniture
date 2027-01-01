import {
  IconColumnInsertLeft,
  IconColumnInsertRight,
  IconColumnRemove,
  IconRowInsertBottom,
  IconRowInsertTop,
  IconRowRemove,
  IconTable,
  IconTablePlus,
  IconTrash,
} from "@tabler/icons-react"
import type { Editor } from "@tiptap/react"
import { maxPostTableColumns, maxPostTableRows } from "@workspace/db/post"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { m } from "@/paraglide/messages"

type Size = { rows: number; columns: number }

const additions = [
  {
    Icon: IconRowInsertTop,
    label: m.posts_table_row_above,
    fits: ({ rows }: Size) => rows < maxPostTableRows,
    run: (editor: Editor) => editor.chain().focus().addRowBefore().run(),
  },
  {
    Icon: IconRowInsertBottom,
    label: m.posts_table_row_below,
    fits: ({ rows }: Size) => rows < maxPostTableRows,
    run: (editor: Editor) => editor.chain().focus().addRowAfter().run(),
  },
  {
    Icon: IconColumnInsertLeft,
    label: m.posts_table_column_left,
    fits: ({ columns }: Size) => columns < maxPostTableColumns,
    run: (editor: Editor) => editor.chain().focus().addColumnBefore().run(),
  },
  {
    Icon: IconColumnInsertRight,
    label: m.posts_table_column_right,
    fits: ({ columns }: Size) => columns < maxPostTableColumns,
    run: (editor: Editor) => editor.chain().focus().addColumnAfter().run(),
  },
]

const removals = [
  {
    Icon: IconRowRemove,
    label: m.posts_table_row_remove,
    fits: ({ rows }: Size) => rows > 1,
    run: (editor: Editor) => editor.chain().focus().deleteRow().run(),
  },
  {
    Icon: IconColumnRemove,
    label: m.posts_table_column_remove,
    fits: ({ columns }: Size) => columns > 1,
    run: (editor: Editor) => editor.chain().focus().deleteColumn().run(),
  },
  {
    Icon: IconTrash,
    label: m.posts_table_remove,
    fits: () => true,
    run: (editor: Editor) => editor.chain().focus().deleteTable().run(),
  },
]

export function TableButton({
  editor,
  size,
  isLocked,
  onInsert,
}: {
  editor: Editor | null
  size: Size | undefined
  isLocked: boolean
  onInsert: () => void
}) {
  if (!editor || !size) {
    return (
      <Button
        variant="ghost"
        size="sm"
        disabled={isLocked}
        aria-label={m.posts_table()}
        onClick={onInsert}
      >
        <IconTablePlus aria-hidden="true" data-icon="inline-start" />
        <span className="sm:hidden">{m.posts_table_short()}</span>
        <span className="max-sm:hidden">{m.posts_table()}</span>
      </Button>
    )
  }
  const items = (list: typeof additions) =>
    list.map(({ Icon, label, fits, run }) => (
      <DropdownMenuItem
        key={label()}
        disabled={!fits(size)}
        onClick={() => {
          run(editor)
        }}
      >
        <Icon aria-hidden="true" />
        {label()}
      </DropdownMenuItem>
    ))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            disabled={isLocked}
            aria-label={m.posts_table_edit()}
          />
        }
      >
        <IconTable aria-hidden="true" data-icon="inline-start" />
        <span className="sm:hidden">{m.posts_table_short()}</span>
        <span className="max-sm:hidden">{m.posts_table_edit()}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-60"
        finalFocus={() => editor.view.dom}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {m.posts_table_size({
              ...size,
              maxRows: maxPostTableRows,
              maxColumns: maxPostTableColumns,
            })}
          </DropdownMenuLabel>
          {items(additions)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>{items(removals)}</DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
