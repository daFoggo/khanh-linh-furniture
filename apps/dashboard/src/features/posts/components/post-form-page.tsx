import { IconArrowLeft, IconHistory } from "@tabler/icons-react"
import { useMutation, useQuery } from "@tanstack/react-query"
import {
  Link,
  useBlocker,
  useHydrated,
  useNavigate,
} from "@tanstack/react-router"
import type { JSONContent } from "@tiptap/react"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ApiError } from "@workspace/core/errors/api-error"
import { reportError } from "@workspace/core/errors/report-error"
import { isLoadingForOther } from "@workspace/core/request/load-for-other"
import {
  hasContent,
  maxPostBlocks,
  maxPostCards,
  maxPostCharacters,
  measurePost,
  postSchema,
} from "@workspace/db/post"
import type { Post } from "@workspace/db/post"
import type { PhotoMeta } from "@workspace/db/product"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Page } from "@workspace/ui/components/page"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import { Textarea } from "@workspace/ui/components/textarea"
import { toast } from "@workspace/ui/components/toast"
import { lazy, Suspense, useRef, useState } from "react"

import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import { useWork } from "@/components/use-work"
import { EndedNotice, UnsureContext, useUnsure } from "@/components/work-drawer"
import { toSlug } from "@/lib/slug"
import type { UploadedPhoto } from "@/lib/upload-photo"
import { m } from "@/paraglide/messages"
import { toPostContent } from "../content"
import {
  createPostMutation,
  postDetailQuery,
  updatePostMutation,
} from "../queries"
import type { PostDetail } from "../queries"
import { HidePostDialog } from "./hide-post-dialog"
import { PhotoPicker } from "./photo-picker"
import { PostError, refusedTexts } from "./post-error"
import { PostHistoryDialog } from "./post-history-dialog"
import { PostStatus } from "./post-status"
import { PostSummary } from "./post-summary"

function EditorMissing() {
  return (
    <div className="flex flex-col items-start gap-3">
      <FailureAlert>{m.posts_editor_missing()}</FailureAlert>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          location.reload()
        }}
      >
        {m.posts_editor_reload()}
      </Button>
    </div>
  )
}

const PostEditor = lazy(() =>
  import("./post-editor").then(
    (mod) => ({ default: mod.PostEditor }),
    (error) => {
      reportError(error)
      return { default: EditorMissing }
    }
  )
)

type Draft = {
  title: string
  slug: string
  summary: string
  authorName: string
  authorNote: string
  photoId: string | undefined
  alt: string
  focusX: string
  focusY: string
  content: JSONContent
}

const fields = [
  "title",
  "slug",
  "summary",
  "authorName",
  "authorNote",
  "cover",
  "alt",
  "focusX",
  "focusY",
  "content",
] as const
type FieldName = (typeof fields)[number]
type Errors = Partial<Record<FieldName, string>>

const invalidTexts: Record<FieldName, () => string> = {
  title: m.posts_title_invalid,
  slug: m.posts_slug_invalid,
  summary: m.posts_summary_invalid,
  authorName: m.posts_author_invalid,
  authorNote: m.posts_author_note_invalid,
  cover: m.form_invalid,
  alt: m.form_required,
  focusX: m.products_focus_invalid,
  focusY: m.products_focus_invalid,
  content: m.posts_content_invalid,
}

const isField = (name: unknown): name is FieldName =>
  fields.some((field) => field === name)

const toDraft = (post: Post | undefined): Draft => ({
  title: post?.title ?? "",
  slug: post?.slug ?? "",
  summary: post?.summary ?? "",
  authorName: post?.authorName ?? "",
  authorNote: post?.authorNote ?? "",
  photoId: post?.cover?.photoId,
  alt: post?.cover?.alt ?? "",
  focusX: String(post?.cover?.focusX ?? 50),
  focusY: String(post?.cover?.focusY ?? 50),
  content: toPostContent(post?.content ?? {}),
})

const toPercent = (text: string) =>
  /^\d{1,3}$/.test(text.trim()) ? Number(text) : -1

const focusOf = (text: string) => {
  const percent = toPercent(text)
  return percent >= 0 && percent <= 100 ? percent : 50
}

const count = (value: number) => new Intl.NumberFormat("vi-VN").format(value)

const parseDraft = ({ photoId, alt, focusX, focusY, ...draft }: Draft) =>
  postSchema.safeParse({
    ...draft,
    slug: draft.slug.trim(),
    summary: draft.summary.replaceAll(/\s*\n\s*/g, " "),
    cover: photoId
      ? {
          photoId,
          alt,
          focusX: toPercent(focusX),
          focusY: toPercent(focusY),
        }
      : null,
  })

function limitTexts(content: JSONContent) {
  const size = measurePost(content)
  return [
    size.blocks > maxPostBlocks &&
      m.posts_too_many_blocks({
        count: count(size.blocks),
        max: count(maxPostBlocks),
      }),
    size.characters > maxPostCharacters &&
      m.posts_too_many_characters({
        count: count(size.characters),
        max: count(maxPostCharacters),
      }),
    size.cards > maxPostCards &&
      m.posts_too_many_cards({
        count: count(size.cards),
        max: count(maxPostCards),
      }),
  ].filter((text) => text !== false)
}

function readRefusal(error: unknown): Errors {
  if (!(error instanceof ApiError)) return {}
  const [field] = error.fields ?? []
  const text = refusedTexts[error.code ?? ""]
  return text && isField(field) ? { [field]: text() } : {}
}

export function PostFormPage({ detail }: { detail?: PostDetail }) {
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const [draft, setDraft] = useState(() => toDraft(detail?.post))
  const [baseline, setBaseline] = useState(() => JSON.stringify(draft))
  const [isSlugTouched, setIsSlugTouched] = useState(
    draft.slug !== toSlug(draft.title)
  )
  const [editorKey, setEditorKey] = useState(0)
  const [photoMeta, setPhotoMeta] = useState<Record<string, PhotoMeta>>(
    detail?.photoMeta ?? {}
  )
  const [seen, setSeen] = useState(detail)
  const [loadedVersion, setLoadedVersion] = useState(detail?.version)
  const [isUnread, setIsUnread] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [clientErrors, setClientErrors] = useState<Errors>({})
  const [isAsking, setIsAsking] = useState(false)
  const allowNextNavigation = useRef(false)

  const create = useMutation(createPostMutation)
  const update = useMutation(updatePostMutation)
  const { refetch } = useQuery({
    ...postDetailQuery(detail?.id ?? 1),
    enabled: detail !== undefined,
  })
  const failure = create.error ?? update.error
  const refused = readRefusal(failure)
  const errors: Errors = { ...refused, ...clientErrors }
  const isSaving = create.isPending || update.isPending
  const isBusy = isSaving || create.isSuccess
  const isLocked = !hydrated || isBusy || isUploading
  const isUnsure = useUnsure(failure)
  const isDirty = JSON.stringify(draft) !== baseline
  const isPublished = Boolean(seen?.publishedAt)
  const size = measurePost(draft.content)
  const limits = limitTexts(draft.content)

  const isContentInvalid = Boolean(errors.content ?? limits[0])

  const change = (next: Partial<Draft>) => {
    setClientErrors({})
    if (Object.keys(refused).length > 0) {
      create.reset()
      update.reset()
    }
    setDraft((current) => ({ ...current, ...next }))
  }
  const addMeta = ({ id, width, height, transparent }: UploadedPhoto) => {
    setPhotoMeta((known) => ({
      ...known,
      [id]: { width, height, transparent },
    }))
  }

  const reloadAfterRestore = async () => {
    const { data, isError } = await refetch()
    if (!data || isError) return false
    const restored = toDraft(data.post)
    setSeen(data)
    setLoadedVersion(data.version)
    setDraft(restored)
    setIsSlugTouched(restored.slug !== toSlug(restored.title))
    setBaseline(JSON.stringify(restored))
    setPhotoMeta((known) => ({ ...known, ...data.photoMeta }))
    setEditorKey((key) => key + 1)
    setClientErrors({})
    update.reset()
    return true
  }

  const showNewer = async () => {
    const { data: newer } = await refetch()
    setIsUnread(!newer || newer.version === seen?.version)
    if (!newer || newer.version === seen?.version) return
    update.reset()
    setSeen(newer)
    setPhotoMeta((known) => ({ ...known, ...newer.photoMeta }))
  }

  const [workWindow, open] = useWork((work: "history" | "hide", onClose) => {
    if (!seen) return null
    const name = draft.title || seen.post.title
    if (work === "history") {
      return (
        <PostHistoryDialog
          id={seen.id}
          name={name}
          isHidden={seen.hiddenAt !== null}
          isDirty={isDirty}
          onRestored={reloadAfterRestore}
          onClose={onClose}
        />
      )
    }
    return (
      <HidePostDialog
        post={{ ...seen, name }}
        onChanged={(version) => {
          if (seen.version === loadedVersion) setLoadedVersion(version)
          setSeen({
            ...seen,
            version,
            hiddenAt: seen.hiddenAt ? null : new Date(),
          })
        }}
        onClose={onClose}
      />
    )
  })

  const blocker = useBlocker({
    disabled: !isDirty,
    enableBeforeUnload: () =>
      !allowNextNavigation.current && !isLoadingForOther(),
    shouldBlockFn: ({ next }) => {
      if (allowNextNavigation.current) {
        allowNextNavigation.current = false
        return false
      }
      if (next.routeId === "/login") setHasEnded(true)
      else if (!isSaving) setIsAsking(true)
      return true
    },
    withResolver: true,
  })

  const findErrors = (
    post: ReturnType<typeof parseDraft>,
    publish: boolean
  ) => {
    const found: Errors = {}
    for (const { path } of post.error?.issues ?? []) {
      const name = path[0] === "cover" ? path[1] : path[0]
      if (isField(name)) found[name] ??= invalidTexts[name]()
    }
    if (found.content && limits[0]) found.content = limits[0]
    if (publish || isPublished) {
      if (!draft.photoId) found.cover ??= m.posts_no_cover()
      if (!draft.summary.trim()) found.summary ??= m.posts_no_summary()
      if (!hasContent(draft.content)) found.content ??= m.posts_no_content()
    }
    return found
  }

  const save = (publish: boolean) => {
    create.reset()
    update.reset()
    setHasEnded(false)
    const parsed = parseDraft(draft)
    const found: Errors = findErrors(parsed, publish)
    setClientErrors(found)
    const first = fields.find((name) => found[name])
    if (!parsed.success || first) {
      document.querySelector<HTMLElement>(`#post-${first}`)?.focus()
      return
    }
    const post = parsed.data
    if (!seen) {
      create.mutate(
        { post, publish },
        {
          onSuccess: ({ id }) => {
            allowNextNavigation.current = true
            toast.add({
              type: "success",
              title: publish ? m.posts_added_published() : m.posts_added(),
            })
            void navigate({
              to: "/posts/$id",
              params: { id: String(id) },
            }).catch(() => {
              allowNextNavigation.current = false
            })
          },
        }
      )
      return
    }
    update.mutate(
      { id: seen.id, version: seen.version, post, publish },
      {
        onSuccess: ({ version }) => {
          setBaseline(JSON.stringify(draft))
          setLoadedVersion(version)
          setSeen({
            ...seen,
            version,
            post,
            publishedAt: seen.publishedAt ?? (publish ? new Date() : null),
          })
          toast.add({
            type: "success",
            title:
              publish && !isPublished
                ? m.posts_published_done()
                : m.save_done(),
          })
        },
      }
    )
  }

  const aboutField = (name: FieldName, hint?: string) => ({
    invalid: errors[name] ? true : undefined,
    describedBy: errors[name] || hint ? `post-${name}-text` : undefined,
    note: errors[name] ? (
      <FieldError id={`post-${name}-text`}>{errors[name]}</FieldError>
    ) : (
      hint && (
        <FieldDescription id={`post-${name}-text`}>{hint}</FieldDescription>
      )
    ),
  })
  const title = aboutField("title")
  const slug = aboutField(
    "slug",
    isPublished ? m.posts_slug_locked() : m.posts_slug_hint()
  )
  const summary = aboutField("summary", m.posts_summary_hint())
  const authorName = aboutField("authorName", m.posts_author_hint())
  const authorNote = aboutField("authorNote", m.posts_author_note_hint())
  const cover = aboutField("cover", m.posts_cover_hint())
  const alt = aboutField("alt", m.posts_photo_alt_hint())
  const focusX = aboutField("focusX")
  const focusY = aboutField("focusY")
  const editorSkeleton = <SkeletonText label={m.posts_loading_editor()} />

  return (
    <UnsureContext value={isUnsure}>
      <Page>
        <div>
          <ButtonLink
            variant="ghost"
            size="sm"
            render={<Link to="/posts" activeOptions={{ exact: true }} />}
          >
            <IconArrowLeft aria-hidden="true" data-icon="inline-start" />
            {m.posts_back()}
          </ButtonLink>
        </div>
        <PageHeading title={seen ? m.posts_edit_title() : m.posts_new_title()}>
          {seen && (
            <div className="flex flex-wrap items-center gap-2">
              <PostStatus
                publishedAt={seen.publishedAt}
                hiddenAt={seen.hiddenAt}
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={isLocked}
                onClick={() => {
                  open("history")
                }}
              >
                <IconHistory aria-hidden="true" data-icon="inline-start" />
                {m.history()}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isLocked}
                onClick={() => {
                  open("hide")
                }}
              >
                {seen.hiddenAt ? m.posts_show() : m.posts_hide()}
              </Button>
            </div>
          )}
        </PageHeading>

        <Card>
          <CardContent>
            <Form
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                save(false)
              }}
            >
              <div className="flex flex-col gap-8">
                {hasEnded && <EndedNotice />}
                {seen && seen.version !== loadedVersion && (
                  <NewerVersion key={seen.version}>
                    <PostSummary post={seen.post} photoMeta={photoMeta} />
                  </NewerVersion>
                )}

                <FieldGroup>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field data-invalid={title.invalid}>
                      <FieldLabel htmlFor="post-title">
                        {m.posts_title_label()}
                      </FieldLabel>
                      <Input
                        id="post-title"
                        value={draft.title}
                        disabled={isBusy}
                        autoComplete="off"
                        placeholder={m.posts_title_example()}
                        aria-invalid={title.invalid}
                        aria-describedby={title.describedBy}
                        onChange={(event) => {
                          const next = event.target.value
                          change({
                            title: next,
                            ...(!isPublished &&
                              !isSlugTouched && { slug: toSlug(next) }),
                          })
                        }}
                      />
                      {title.note}
                    </Field>
                    <Field data-invalid={slug.invalid}>
                      <FieldLabel htmlFor="post-slug">
                        {m.posts_slug()}
                      </FieldLabel>
                      <Input
                        id="post-slug"
                        value={draft.slug}
                        disabled={isPublished || isBusy}
                        autoComplete="off"
                        placeholder={m.posts_slug_example()}
                        aria-invalid={slug.invalid}
                        aria-describedby={slug.describedBy}
                        onChange={(event) => {
                          setIsSlugTouched(true)
                          change({ slug: event.target.value })
                        }}
                      />
                      {slug.note}
                    </Field>
                  </div>
                  <Field data-invalid={summary.invalid}>
                    <FieldLabel htmlFor="post-summary">
                      {m.posts_summary()}
                    </FieldLabel>
                    <Textarea
                      id="post-summary"
                      value={draft.summary}
                      disabled={isBusy}
                      placeholder={m.posts_summary_example()}
                      aria-invalid={summary.invalid}
                      aria-describedby={summary.describedBy}
                      onChange={(event) => {
                        change({ summary: event.target.value })
                      }}
                    />
                    {summary.note}
                  </Field>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Field data-invalid={authorName.invalid}>
                      <FieldLabel htmlFor="post-authorName">
                        {m.posts_author()}
                      </FieldLabel>
                      <Input
                        id="post-authorName"
                        value={draft.authorName}
                        disabled={isBusy}
                        autoComplete="off"
                        placeholder={m.posts_author_example()}
                        aria-invalid={authorName.invalid}
                        aria-describedby={authorName.describedBy}
                        onChange={(event) => {
                          change({ authorName: event.target.value })
                        }}
                      />
                      {authorName.note}
                    </Field>
                    <Field data-invalid={authorNote.invalid}>
                      <FieldLabel htmlFor="post-authorNote">
                        {m.posts_author_note()}
                      </FieldLabel>
                      <Input
                        id="post-authorNote"
                        value={draft.authorNote}
                        disabled={isBusy}
                        autoComplete="off"
                        placeholder={m.posts_author_note_example()}
                        aria-invalid={authorNote.invalid}
                        aria-describedby={authorNote.describedBy}
                        onChange={(event) => {
                          change({ authorNote: event.target.value })
                        }}
                      />
                      {authorNote.note}
                    </Field>
                  </div>
                </FieldGroup>

                <FieldSet data-invalid={cover.invalid}>
                  <FieldLegend>{m.posts_cover()}</FieldLegend>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
                    <Field data-invalid={cover.invalid}>
                      <PhotoPicker
                        id="post-cover"
                        photoId={draft.photoId}
                        meta={
                          draft.photoId ? photoMeta[draft.photoId] : undefined
                        }
                        alt={draft.alt}
                        focusX={focusOf(draft.focusX)}
                        focusY={focusOf(draft.focusY)}
                        isBusy={isBusy}
                        onBusy={setIsUploading}
                        onPhoto={(photo) => {
                          addMeta(photo)
                          change({ photoId: photo.id })
                        }}
                      >
                        {draft.photoId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isLocked}
                            onClick={() => {
                              change({
                                photoId: undefined,
                                alt: "",
                                focusX: "50",
                                focusY: "50",
                              })
                            }}
                          >
                            {m.posts_cover_remove()}
                          </Button>
                        )}
                      </PhotoPicker>
                      {cover.note}
                    </Field>
                    {draft.photoId && (
                      <FieldGroup>
                        <Field data-invalid={alt.invalid}>
                          <FieldLabel htmlFor="post-alt">
                            {m.posts_photo_alt()}
                          </FieldLabel>
                          <Input
                            id="post-alt"
                            value={draft.alt}
                            maxLength={200}
                            disabled={isBusy}
                            autoComplete="off"
                            placeholder={m.posts_cover_alt_example()}
                            aria-invalid={alt.invalid}
                            aria-describedby={alt.describedBy}
                            onChange={(event) => {
                              change({ alt: event.target.value })
                            }}
                          />
                          {alt.note}
                        </Field>
                        <div className="grid grid-cols-2 gap-4">
                          <Field data-invalid={focusX.invalid}>
                            <FieldLabel htmlFor="post-focusX">
                              {m.rooms_focus_x()}
                            </FieldLabel>
                            <Input
                              id="post-focusX"
                              inputMode="numeric"
                              value={draft.focusX}
                              disabled={isBusy}
                              aria-invalid={focusX.invalid}
                              aria-describedby={focusX.describedBy}
                              onChange={(event) => {
                                change({ focusX: event.target.value })
                              }}
                            />
                            {focusX.note}
                          </Field>
                          <Field data-invalid={focusY.invalid}>
                            <FieldLabel htmlFor="post-focusY">
                              {m.rooms_focus_y()}
                            </FieldLabel>
                            <Input
                              id="post-focusY"
                              inputMode="numeric"
                              value={draft.focusY}
                              disabled={isBusy}
                              aria-invalid={focusY.invalid}
                              aria-describedby={focusY.describedBy}
                              onChange={(event) => {
                                change({ focusY: event.target.value })
                              }}
                            />
                            {focusY.note}
                          </Field>
                        </div>
                      </FieldGroup>
                    )}
                  </div>
                </FieldSet>

                <FieldSet
                  className="min-w-0"
                  aria-labelledby="post-content-label"
                  data-invalid={isContentInvalid || undefined}
                >
                  <FieldLegend id="post-content-label">
                    {m.posts_content()}
                  </FieldLegend>
                  {hydrated ? (
                    <Suspense fallback={editorSkeleton}>
                      <PostEditor
                        key={editorKey}
                        id="post-content"
                        content={draft.content}
                        isEditable={!isBusy}
                        isInvalid={isContentInvalid}
                        cards={size.cards}
                        photoMeta={photoMeta}
                        onUploaded={addMeta}
                        onChange={(content) => {
                          change({ content })
                        }}
                      />
                    </Suspense>
                  ) : (
                    editorSkeleton
                  )}
                  {isContentInvalid && (
                    <div id="post-content-text" className="flex flex-col gap-1">
                      {limits.map((text) => (
                        <FieldError key={text}>{text}</FieldError>
                      ))}
                      {errors.content && !limits[0] && (
                        <FieldError>{errors.content}</FieldError>
                      )}
                    </div>
                  )}
                </FieldSet>

                {isStale(failure) && (
                  <StaleNotice
                    isUnread={isUnread}
                    onShow={() => {
                      void showNewer()
                    }}
                  />
                )}
                {failure &&
                  !isStale(failure) &&
                  Object.keys(refused).length === 0 && (
                    <PostError
                      error={failure}
                      unanswered={seen ? undefined : m.posts_save_unanswered()}
                    />
                  )}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={isLocked}>
                    {isBusy && <Spinner />}
                    {isPublished ? m.save() : m.posts_save_draft()}
                  </Button>
                  {!isPublished && !seen?.hiddenAt && (
                    <Button
                      variant="secondary"
                      disabled={isLocked}
                      onClick={() => {
                        save(true)
                      }}
                    >
                      {m.posts_publish()}
                    </Button>
                  )}
                </div>
              </div>
            </Form>
          </CardContent>
        </Card>
        {workWindow}
        <AlertDialog
          open={isAsking && blocker.status === "blocked"}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setIsAsking(false)
              blocker.reset?.()
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.discard_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {isUnsure ? m.discard_text_unsure() : m.discard_text()}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.discard_keep()}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setIsAsking(false)
                  create.reset()
                  blocker.proceed?.()
                }}
              >
                {m.discard()}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Page>
    </UnsureContext>
  )
}
