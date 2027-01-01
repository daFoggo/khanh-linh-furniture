import {
  IconArmchair,
  IconBold,
  IconH2,
  IconH3,
  IconItalic,
  IconLink,
  IconList,
  IconListNumbers,
  IconPhotoPlus,
} from "@tabler/icons-react"
import { Selection } from "@tiptap/pm/state"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import type { Editor, JSONContent } from "@tiptap/react"
import { maxPostTableColumns, maxPostTableRows } from "@workspace/db/post"
import type { PhotoMeta } from "@workspace/db/product"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useMemo, useState } from "react"

import { useWork } from "@/components/use-work"
import type { UploadedPhoto } from "@/lib/upload-photo"
import { m } from "@/paraglide/messages"
import { toPostContent } from "../content"
import { postExtensions } from "../extensions"
import { cleanPastedHtml } from "../paste"
import type { Dropped } from "../paste"
import { newTable, readTableSize } from "../table"
import { LinkDrawer, PhotoDrawer, ProductDrawer } from "./insert-drawers"
import { BlocksContext } from "./post-blocks"
import type { PhotoAttrs } from "./post-blocks"
import { TableButton } from "./table-button"

type Work = "link" | "product" | "photo" | PhotoAttrs

const tableLimits = {
  rows: maxPostTableRows,
  columns: maxPostTableColumns,
}

const droppedTexts: Record<Dropped, () => string> = {
  links: m.posts_dropped_links,
  photos: m.posts_dropped_photos,
  tables: () => m.posts_dropped_tables(tableLimits),
  cells: () => m.posts_dropped_cells(tableLimits),
}

const tools = [
  {
    value: "h2",
    Icon: IconH2,
    label: m.posts_heading_2,
    isOn: (editor: Editor) => editor.isActive("heading", { level: 2 }),
    run: (editor: Editor) =>
      editor.chain().focus().toggleHeading({ level: 2 }).run(),
    staysOutOfTables: true,
  },
  {
    value: "h3",
    Icon: IconH3,
    label: m.posts_heading_3,
    isOn: (editor: Editor) => editor.isActive("heading", { level: 3 }),
    run: (editor: Editor) =>
      editor.chain().focus().toggleHeading({ level: 3 }).run(),
    staysOutOfTables: true,
  },
  {
    value: "bold",
    Icon: IconBold,
    label: m.posts_bold,
    isOn: (editor: Editor) => editor.isActive("bold"),
    run: (editor: Editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    value: "italic",
    Icon: IconItalic,
    label: m.posts_italic,
    isOn: (editor: Editor) => editor.isActive("italic"),
    run: (editor: Editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    value: "bullet",
    Icon: IconList,
    label: m.posts_bullet_list,
    isOn: (editor: Editor) => editor.isActive("bulletList"),
    run: (editor: Editor) => editor.chain().focus().toggleBulletList().run(),
    staysOutOfTables: true,
  },
  {
    value: "ordered",
    Icon: IconListNumbers,
    label: m.posts_ordered_list,
    isOn: (editor: Editor) => editor.isActive("orderedList"),
    run: (editor: Editor) => editor.chain().focus().toggleOrderedList().run(),
    staysOutOfTables: true,
  },
  {
    value: "link",
    Icon: IconLink,
    label: m.posts_link,
    isOn: (editor: Editor) => editor.isActive("link"),
  },
]

function insertBlock(editor: Editor, block: JSONContent) {
  const { $from, $to, to } = editor.state.selection
  const isInEmptyLine =
    $from.depth === 1 && $from.sameParent($to) && $from.parent.childCount === 0
  const end = $to.depth > 0 ? $to.after(1) : to
  const start = isInEmptyLine ? $from.before(1) : end
  const next = editor.state.doc.resolve(end).nodeAfter
  editor
    .chain()
    .insertContentAt(
      { from: start, to: end },
      next && !next.isAtom ? [block] : [block, { type: "paragraph" }]
    )
    .command(({ tr }) => {
      tr.setSelection(Selection.near(tr.doc.resolve(start + 1)))
      return true
    })
    .run()
}

function saveLink(editor: Editor, href: string) {
  const chain = editor.chain().extendMarkRange("link")
  if (editor.state.selection.empty && !editor.isActive("link")) {
    chain
      .insertContent({
        type: "text",
        text: href,
        marks: [{ type: "link", attrs: { href } }],
      })
      .run()
  } else chain.setLink({ href }).run()
}

export function PostEditor({
  id,
  content,
  isEditable,
  isInvalid,
  cards,
  photoMeta,
  onUploaded,
  onChange,
}: {
  id: string
  content: JSONContent
  isEditable: boolean
  isInvalid: boolean
  cards: number
  photoMeta: Record<string, PhotoMeta>
  onUploaded: (photo: UploadedPhoto) => void
  onChange: (next: JSONContent) => void
}) {
  const [dropped, setDropped] = useState<Dropped[]>([])

  const refuseFiles = (data: DataTransfer | null) => {
    if (!data?.files.length || data.types.includes("text/html")) return false
    setDropped(["photos"])
    return true
  }

  const editor = useEditor({
    extensions: postExtensions,
    content: content.content?.length ? content : "",
    immediatelyRender: false,
    injectCSS: false,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        ...(isInvalid && {
          "aria-invalid": "true",
          "aria-describedby": `${id}-text`,
        }),
      },
      transformPastedHTML: (html) => {
        const pasted = cleanPastedHtml(html)
        setDropped(pasted.dropped)
        return pasted.html
      },
      handlePaste: (_view, event) => refuseFiles(event.clipboardData),
      handleDrop: (_view, event) => refuseFiles(event.dataTransfer),
    },
    onCreate: ({ editor: made }) => {
      made.on("tableFull", () => {
        setDropped(["cells"])
      })
    },
    onUpdate: ({ editor: changed }) => {
      onChange(toPostContent(changed.getJSON()))
    },
  })

  const [workWindow, open] = useWork((work: Work, onClose) => {
    if (!editor) return null
    const finishWith = (act: () => void) => {
      act()
      onClose()
      editor.commands.focus()
    }
    if (work === "link") {
      const href: unknown = editor.getAttributes("link")["href"]
      return (
        <LinkDrawer
          href={typeof href === "string" ? href : ""}
          onSave={(address) => {
            finishWith(() => {
              saveLink(editor, address)
            })
          }}
          onRemove={() => {
            finishWith(() => {
              editor.chain().extendMarkRange("link").unsetLink().run()
            })
          }}
          onClose={onClose}
        />
      )
    }
    if (work === "product") {
      return (
        <ProductDrawer
          cards={cards}
          onInsert={(productId) => {
            finishWith(() => {
              insertBlock(editor, { type: "productCard", attrs: { productId } })
            })
          }}
          onClose={onClose}
        />
      )
    }
    return (
      <PhotoDrawer
        photo={work === "photo" ? undefined : work}
        photoMeta={photoMeta}
        onUploaded={onUploaded}
        onSave={(attrs) => {
          finishWith(() => {
            if (work === "photo") insertBlock(editor, { type: "photo", attrs })
            else editor.commands.updateAttributes("photo", attrs)
          })
        }}
        onClose={onClose}
      />
    )
  })

  const now = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current && {
        pressed: tools
          .filter(({ isOn }) => isOn(current))
          .map(({ value }) => value),
        table: readTableSize(current),
      },
  })
  const blocks = useMemo(
    () => ({
      photoMeta,
      onEditPhoto: (photo: PhotoAttrs) => {
        open(photo)
      },
    }),
    [photoMeta, open]
  )
  const isLocked = !editor || !isEditable
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="sticky top-0 z-10 flex flex-col gap-2 bg-card py-2">
        <div className="-mx-2 flex flex-wrap items-center gap-y-1 sm:gap-x-1">
          <ToggleGroup
            multiple
            value={now?.pressed ?? []}
            disabled={isLocked}
            aria-label={m.posts_toolbar()}
            className="gap-1 max-sm:w-full"
          >
            {tools.map(({ value, Icon, label, run, staysOutOfTables }) => (
              <Tooltip key={value}>
                <TooltipTrigger
                  render={
                    <ToggleGroupItem
                      value={value}
                      aria-label={label()}
                      disabled={
                        isLocked || (!!staysOutOfTables && !!now?.table)
                      }
                      aria-haspopup={value === "link" ? "dialog" : undefined}
                      className="w-10 min-w-0 max-sm:flex-1"
                      onClick={() => {
                        if (editor && run) run(editor)
                        else open("link")
                      }}
                    />
                  }
                >
                  <Icon aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent>{label()}</TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
          <Button
            variant="ghost"
            size="sm"
            disabled={isLocked}
            aria-label={m.posts_photo()}
            aria-haspopup="dialog"
            onClick={() => {
              open("photo")
            }}
          >
            <IconPhotoPlus aria-hidden="true" data-icon="inline-start" />
            <span className="sm:hidden">{m.posts_photo_short()}</span>
            <span className="max-sm:hidden">{m.posts_photo()}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isLocked}
            aria-label={m.posts_product()}
            aria-haspopup="dialog"
            onClick={() => {
              open("product")
            }}
          >
            <IconArmchair aria-hidden="true" data-icon="inline-start" />
            <span className="sm:hidden">{m.posts_product_short()}</span>
            <span className="max-sm:hidden">{m.posts_product()}</span>
          </Button>
          <TableButton
            editor={editor}
            size={now?.table}
            isLocked={isLocked}
            onInsert={() => {
              if (!editor) return
              insertBlock(editor, newTable)
              editor.commands.focus()
            }}
          />
        </div>
        {dropped.length > 0 && (
          <Alert>
            {dropped.map((kind) => (
              <AlertDescription key={kind}>
                {droppedTexts[kind]()}
              </AlertDescription>
            ))}
            <div className="pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDropped([])
                }}
              >
                {m.dialog_close()}
              </Button>
            </div>
          </Alert>
        )}
      </div>
      <div className="relative" inert={!isEditable}>
        {!content.content?.length && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 px-4 py-3.25 text-base text-muted-foreground"
          >
            {m.posts_content_hint()}
          </div>
        )}
        <BlocksContext value={blocks}>
          <EditorContent editor={editor} />
        </BlocksContext>
      </div>
      {workWindow}
    </div>
  )
}
