import { IconArticle, IconDots, IconPlus } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { Link, useHydrated, useNavigate } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { photoUrl } from "@workspace/db/photo-sizes"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/components/page"
import { Photo } from "@workspace/ui/components/photo"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNote,
  TableRow,
} from "@workspace/ui/components/table"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { ListPager, ListSearch, StatusSelect } from "@/components/list-tools"
import { useWork } from "@/components/use-work"
import { finish } from "@/lib/finish"
import { formatTime } from "@/lib/format-time"
import { m } from "@/paraglide/messages"
import { postsQuery, publishPostMutation } from "../queries"
import type { PostRow } from "../queries"
import type { PostsSearch } from "../schemas"
import { HidePostDialog } from "./hide-post-dialog"
import { PostError } from "./post-error"
import { PostHistoryDialog } from "./post-history-dialog"
import { PostStatus } from "./post-status"

type Work = { action: "publish" | "hide" | "history"; row: PostRow }

const statusLabels = {
  published: m.posts_status_shown,
  draft: m.posts_status_draft,
  hidden: m.posts_status_hidden,
}

export function PostsPage({ filter }: { filter: PostsSearch }) {
  const { data } = useSuspenseQuery(postsQuery(filter))
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const [workWindow, open] = useWork(
    ({ action, row }: Work, onClose: () => void) => {
      if (action === "publish") {
        return <PublishPostDialog row={row} onClose={onClose} />
      }
      if (action === "hide") {
        return (
          <HidePostDialog
            post={{ ...row, name: row.title }}
            onClose={onClose}
          />
        )
      }
      return (
        <PostHistoryDialog
          id={row.id}
          name={row.title}
          isHidden={row.hiddenAt !== null}
          onClose={onClose}
        />
      )
    }
  )

  const isFiltered = filter.q !== "" || filter.status !== "all"
  const goFilter = (patch: Partial<PostsSearch>) => {
    void navigate({ to: "/posts", search: { ...filter, ...patch, page: 1 } })
  }

  return (
    <Page>
      <PageHeading title={m.posts_title()} lead={m.posts_lead()}>
        <ButtonLink render={<Link to="/posts/new" />}>
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.posts_add()}
        </ButtonLink>
      </PageHeading>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <ListSearch
                q={filter.q}
                example={m.posts_search_example()}
                onSearch={(q) => goFilter({ q })}
              />
              <StatusSelect
                status={filter.status}
                labels={statusLabels}
                onSelect={(status) => goFilter({ status })}
              />
            </div>
            {data.items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <IconArticle aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {isFiltered ? m.posts_none_found() : m.posts_empty()}
                  </EmptyTitle>
                  <EmptyDescription>
                    {isFiltered
                      ? m.posts_none_found_text()
                      : m.posts_empty_text()}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table aria-label={m.posts_title()}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{m.posts_title_label()}</TableHead>
                    <TableHead className="max-md:hidden">
                      {m.posts_status()}
                    </TableHead>
                    <TableHead className="max-lg:hidden">
                      {m.posts_published_at()}
                    </TableHead>
                    <TableHead className="max-lg:hidden">
                      {m.posts_updated_at()}
                    </TableHead>
                    <TableHead>
                      <VisuallyHidden>{m.posts_edit()}</VisuallyHidden>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableHead scope="row" wrap>
                        <div className="flex items-center gap-3">
                          <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-tone">
                            {row.cover ? (
                              <Photo
                                src={photoUrl(
                                  row.cover.id,
                                  Math.min(400, row.cover.width)
                                )}
                                width={row.cover.width}
                                height={row.cover.height}
                                alt={row.title}
                              />
                            ) : (
                              <div className="grid size-full place-items-center text-muted-foreground">
                                <IconArticle
                                  aria-hidden="true"
                                  className="size-5"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <Link
                              to="/posts/$id"
                              params={{ id: String(row.id) }}
                              className="font-semibold text-foreground hover:underline"
                            >
                              {row.title}
                            </Link>
                            <TableNote>
                              <span className="max-lg:hidden">{row.slug}</span>
                              <span className="lg:hidden">
                                {m.posts_updated_note({
                                  time: formatTime(row.updatedAt),
                                })}
                              </span>
                            </TableNote>
                            <div className="md:hidden">
                              <PostStatus
                                publishedAt={row.publishedAt}
                                hiddenAt={row.hiddenAt}
                              />
                            </div>
                          </div>
                        </div>
                      </TableHead>
                      <TableCell className="max-md:hidden">
                        <PostStatus
                          publishedAt={row.publishedAt}
                          hiddenAt={row.hiddenAt}
                        />
                      </TableCell>
                      <TableCell className="max-lg:hidden">
                        {row.publishedAt
                          ? formatTime(row.publishedAt)
                          : m.posts_date_none()}
                      </TableCell>
                      <TableCell className="max-lg:hidden">
                        {formatTime(row.updatedAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={m.posts_menu({ name: row.title })}
                                  disabled={!hydrated}
                                />
                              }
                            >
                              <IconDots aria-hidden="true" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="min-w-48"
                            >
                              <DropdownMenuItem
                                render={
                                  <Link
                                    to="/posts/$id"
                                    params={{ id: String(row.id) }}
                                  />
                                }
                              >
                                {m.posts_edit()}
                              </DropdownMenuItem>
                              {row.publishedAt && !row.hiddenAt && (
                                <DropdownMenuLinkItem
                                  href={`/bai-viet/${row.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {m.posts_view_web()}
                                </DropdownMenuLinkItem>
                              )}
                              {!row.publishedAt && !row.hiddenAt && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    open({ action: "publish", row })
                                  }}
                                >
                                  {m.posts_publish()}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => {
                                  open({ action: "hide", row })
                                }}
                              >
                                {row.hiddenAt ? m.posts_show() : m.posts_hide()}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  open({ action: "history", row })
                                }}
                              >
                                {m.history()}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            <ListPager list={data} summary={m.posts_page_summary} to="/posts" />
          </div>
        </CardContent>
      </Card>
      {workWindow}
    </Page>
  )
}

function PublishPostDialog({
  row: { id, version, title },
  onClose,
}: {
  row: PostRow
  onClose: () => void
}) {
  const publish = useMutation(publishPostMutation)
  return (
    <ConfirmDialog
      title={m.posts_publish_title()}
      text={m.posts_publish_text({ name: title })}
      action={m.posts_publish()}
      isBusy={publish.isPending}
      failure={publish.error}
      error={publish.isError && <PostError error={publish.error} />}
      onConfirm={() => {
        publish.mutate(
          { id, version },
          {
            onSuccess: () => {
              finish(m.posts_published_done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
