import { ApiError } from "@workspace/core/errors/api-error"
import type { User } from "@workspace/db/user"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import {
  runInServerRequest,
  withServerFnExecution,
} from "@/lib/__tests__/server-fn"
import * as fns from "../functions"

vi.mock("@tanstack/react-start", async (load) =>
  withServerFnExecution(await load<{ createServerFn: unknown }>())
)

const state = vi.hoisted<{ session: User | "unavailable" | null }>(() => ({
  session: null,
}))
vi.mock("@workspace/auth/instance", () => ({
  auth: {
    load: () => Promise.resolve(state.session),
    hasEnded: () => false,
    clearEnded: () => undefined,
  },
}))
vi.mock("@workspace/core/env", () => ({ env: {} }))

const sample = {
  slug: "chon-sofa",
  title: "Chọn sofa",
  summary: "",
  cover: null,
  content: { type: "doc" as const, content: [] },
}

const handlers = vi.hoisted(() => {
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- hoisted above every import
  const answer = () => vi.fn<() => Promise<unknown>>().mockResolvedValue({})
  return {
    readPosts: answer(),
    readPostProducts: answer(),
    readPostForEdit: answer(),
    readPostHistory: answer(),
    readOldPost: answer(),
    addPost: answer(),
    changePost: answer(),
    publishDraftPost: answer(),
    hidePost: answer(),
    bringPostBack: answer(),
  }
})
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const linked = (href: string) => ({
  type: "paragraph" as const,
  content: [
    {
      type: "text" as const,
      text: "x",
      marks: [{ type: "link" as const, attrs: { href } }],
    },
  ],
})
const target = { id: 1, version: 2 }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  [
    "getPosts",
    () => fns.getPosts({ data: { q: "", status: "all", page: 1 } }),
    handlers.readPosts,
  ],
  ["getPostProducts", () => fns.getPostProducts(), handlers.readPostProducts],
  ["getPost", () => fns.getPost({ data: { id: 1 } }), handlers.readPostForEdit],
  [
    "getPostHistory",
    () => fns.getPostHistory({ data: { id: 1 } }),
    handlers.readPostHistory,
  ],
  ["getOldPost", () => fns.getOldPost({ data: target }), handlers.readOldPost],
  [
    "createPost",
    () => fns.createPost({ data: { post: sample, publish: false } }),
    handlers.addPost,
  ],
  [
    "updatePost",
    () => fns.updatePost({ data: { ...target, post: sample, publish: true } }),
    handlers.changePost,
  ],
  [
    "publishPost",
    () => fns.publishPost({ data: target }),
    handlers.publishDraftPost,
  ],
  [
    "setPostHidden",
    () => fns.setPostHidden({ data: { ...target, isHidden: true } }),
    handlers.hidePost,
  ],
  [
    "restorePost",
    () => fns.restorePost({ data: { ...target, from: 1 } }),
    handlers.bringPostBack,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/posts", run)

test("tests cover every exported post server function", () => {
  expect(calls.map(([name]) => name).toSorted()).toEqual(
    Object.keys(fns).toSorted()
  )
})

test.each(calls)(
  "%s refuses guests, and answers staff and owners",
  async (_name, call, handler) => {
    state.session = null
    await expect(inRequest(call)).rejects.toMatchObject({
      options: { to: "/login" },
    })
    expect(handler).not.toHaveBeenCalled()

    state.session = "unavailable"
    await expect(inRequest(call)).rejects.toEqual(new ApiError(503))
    expect(handler).not.toHaveBeenCalled()

    for (const user of [staff, owner]) {
      handler.mockClear()
      state.session = user
      // oxlint-disable-next-line no-await-in-loop -- each role runs with its own session state
      await inRequest(call)
      expect(handler).toHaveBeenCalledTimes(1)
    }
  }
)

test.each(["createPost", "updatePost"] as const)(
  "%s refuses a block or a link that is not allowed",
  async (name) => {
    state.session = staff
    for (const block of [{ type: "image" }, linked("javascript:alert(1)")]) {
      const content: unknown = { type: "doc", content: [block] }
      const data: unknown = {
        ...target,
        publish: false,
        post: { ...sample, content },
      }
      const call: unknown = Reflect.get(fns, name)
      // oxlint-disable-next-line no-await-in-loop -- one session is shared by the calls
      await expect(
        inRequest(async () =>
          Reflect.apply(Object(call), undefined, [{ data }])
        )
      ).rejects.toThrow(/content/)
    }
    expect(handlers.addPost).not.toHaveBeenCalled()
    expect(handlers.changePost).not.toHaveBeenCalled()
  }
)
