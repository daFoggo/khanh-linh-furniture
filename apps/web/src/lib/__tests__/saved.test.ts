import { beforeEach, expect, test, vi } from "vite-plus/test"

const stored = new Map<string, string>()
const storage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
}
const refuse = () => {
  throw new DOMException("blocked", "SecurityError")
}

const open = async (local: object = storage) => {
  vi.resetModules()
  vi.stubGlobal("window", new EventTarget())
  vi.stubGlobal("localStorage", local)
  return import("../saved")
}
const ids = ({ readSaved }: Awaited<ReturnType<typeof open>>) =>
  readSaved().map(({ id }) => id)

beforeEach(() => stored.clear())

test("a saved product stays for the next visit, the newest first", async () => {
  const saved = await open()
  saved.toggleSaved({ id: 1, colourId: 11 })
  saved.toggleSaved({ id: 2, colourId: null })
  expect((await open()).readSaved()).toEqual([
    { id: 2, colourId: null },
    { id: 1, colourId: 11 },
  ])
})

test("taking one off hands back the way to undo it, in its old place", async () => {
  const saved = await open()
  for (const id of [1, 2, 3]) saved.toggleSaved({ id, colourId: null })
  const undo = saved.removeSaved(2)
  expect(ids(saved)).toEqual([3, 1])
  undo()
  undo()
  expect(ids(saved)).toEqual([3, 2, 1])
})

test("a hidden product is kept, and does not count until it is back", async () => {
  const saved = await open()
  for (const id of [1, 2, 3]) saved.toggleSaved({ id, colourId: null })
  saved.markShown([3, 2, 1], [1, 3])
  expect(ids(saved)).toEqual([3, 2, 1])
  expect(saved.countSaved(saved.readSaved())).toBe(2)
  saved.toggleSaved({ id: 4, colourId: null })
  expect(saved.countSaved(saved.readSaved())).toBe(3)
  saved.markShown([4, 3, 2, 1], [1, 2, 3, 4])
  expect(saved.countSaved(saved.readSaved())).toBe(4)
})

test("what was saved while the answer was on its way is not called hidden", async () => {
  const saved = await open()
  saved.toggleSaved({ id: 1, colourId: null })
  saved.toggleSaved({ id: 2, colourId: null })
  saved.markShown([1], [1])
  expect(saved.countSaved(saved.readSaved())).toBe(2)
})

test("a browser that blocks storage keeps the list while the page is open", async () => {
  const saved = await open({ getItem: refuse, setItem: refuse })
  saved.toggleSaved({ id: 1, colourId: null })
  expect(ids(saved)).toEqual([1])
})

test("a full storage loses nothing on the open page", async () => {
  stored.set("da-luu", JSON.stringify([{ id: 1, colourId: null }]))
  const saved = await open({ ...storage, setItem: refuse })
  saved.toggleSaved({ id: 2, colourId: null })
  expect(ids(saved)).toEqual([2, 1])
})

test("a text that is not ours in the storage is an empty list", async () => {
  for (const text of ["{", "null", '{"a":1}', '[{"id":"x"}]']) {
    stored.set("da-luu", text)
    // oxlint-disable-next-line no-await-in-loop -- one storage holds one text at a time
    expect((await open()).readSaved()).toEqual([])
  }
})

test("the same list is the same value, so that a page draws once", async () => {
  const saved = await open()
  saved.toggleSaved({ id: 1, colourId: null })
  expect(saved.readSaved()).toBe(saved.readSaved())
})
