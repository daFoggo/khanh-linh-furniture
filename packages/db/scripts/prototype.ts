import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { runInNewContext } from "node:vm"

import { z } from "zod/mini"

import { hues } from "../src/product.ts"

export const prototypeFolder = `${import.meta.dirname}/../../../prototype/design`

const hue = z.enum(hues)
const extraPhoto = z.object({
  f: z.string(),
  t: z.enum(["p", "g", "c", "v"]),
  n: z.string(),
})
const four = z.tuple([z.number(), z.number(), z.number(), z.number()])

const dataSchema = z.object({
  P: z.array(
    z.object({
      k: z.string(),
      a: z.optional(z.literal(1)),
      c: z.string(),
      h: hue,
      t: z.optional(z.string()),
      n: z.string(),
      m: z.string(),
      p: z.int(),
      o: z.optional(z.int()),
      d: z.string(),
      sz: z.tuple([z.int(), z.int(), z.int()]),
      b: z.optional(four),
      s: z.optional(z.int()),
      w: z.optional(z.literal(1)),
      hang: z.optional(z.literal(1)),
      scene: z.optional(z.string()),
      at: z.optional(z.string()),
    })
  ),
  BEST: z.array(z.string()),
  CATS: z.array(
    z.tuple(
      [
        z.string(),
        z.string(),
        z.string(),
        z.number(),
        z.number(),
        z.string(),
        z.string(),
        z.string(),
      ],
      z.string()
    )
  ),
  HUE: z.record(hue, z.tuple([z.string(), z.string()])),
  ROOMS: z.array(
    z.tuple([
      z.string(),
      z.string(),
      z.string(),
      z.string(),
      z.array(z.string()),
    ])
  ),
  MORE: z.array(z.array(z.string())),
  RULE: z.object({
    coc: z.number(),
    free: z.int(),
    phi: z.int(),
    ngay: z.tuple([z.int(), z.int()]),
    xa: z.tuple([z.int(), z.int()]),
    chot: z.int(),
    tra: z.int(),
    bh: z.tuple([z.int(), z.int()]),
    mo: z.tuple([z.string(), z.string()]),
    nghi: z.array(z.string()),
  }),
  ANH: z.record(
    z.string(),
    z.object({
      anh: z.array(extraPhoto),
      mau: z.array(
        z.object({
          f: z.string(),
          n: z.string(),
          d: z.string(),
          g: z.union([hue, z.literal("")]),
        })
      ),
    })
  ),
})

function part(source: string, from: string, to: string) {
  const start = source.indexOf(from)
  const end = source.indexOf(to, start)
  if (start === -1 || end === -1) throw new Error(`no "${from}" in prototype`)
  return source.slice(start, end)
}

const plain = (html: string) =>
  html
    .replaceAll(/<span data-r="(\w+)">[^<]*<\/span>/g, "{$1}")
    .replaceAll("&nbsp;", " ")

function matches(html: string, pattern: RegExp) {
  const found = html
    .matchAll(pattern)
    .map(
      ([, first = "", second = ""]) => [plain(first), plain(second)] as const
    )
    .toArray()
  if (found.length === 0) throw new Error(`no ${pattern} in prototype`)
  return found
}

export async function readPrototype() {
  const [app, photos, rooms, help] = await Promise.all(
    ["app.js", "anh-mon.js", "phong.js", "ho-tro.html"].map((file) =>
      readFile(join(prototypeFolder, file), "utf8")
    )
  )
  if (!app || !photos || !rooms || !help) throw new Error("empty prototype")
  const source = [
    part(app, "const P = [", "const by ="),
    part(app, "const BEST =", "const $ ="),
    part(app, "const RULE =", "const GIO ="),
    part(rooms, "const MORE =", "const SHAPE ="),
    photos,
    "JSON.stringify({ P, BEST, CATS, HUE, ROOMS, MORE, RULE, ANH })",
  ].join("\n")
  return {
    ...dataSchema.parse(JSON.parse(z.string().parse(runInNewContext(source)))),
    faqs: matches(
      help,
      /<details[^>]*><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g
    ),
    showrooms: matches(help, /<li[^>]*><h3>(.*?)<\/h3><p>(.*?)<\/p>/g),
  }
}
