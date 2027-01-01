import { createHash, createHmac } from "node:crypto"
import { once } from "node:events"
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { IncomingMessage, RequestListener } from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { buffer } from "node:stream/consumers"

import {
  afterAll,
  afterEach,
  beforeAll,
  expect,
  test,
  vi,
} from "vite-plus/test"

import { maxPhotoBytes } from "../photo-sizes.ts"
import {
  localPhotoStore,
  type PhotoStore,
  r2PhotoStore,
  signRequest,
} from "../photo-store.server.ts"

const id = "0123456789abcdef0123456789abcdef"
const file = `${id}-400.webp`
const account = {
  accountId: "test-account",
  bucket: "test-bucket",
  accessKeyId: "test-access-key",
  secretAccessKey: "test-secret/key+1",
}

const sha256 = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex")

function expectedSignature(request: IncomingMessage, body: Buffer) {
  const [, day = "", names = ""] =
    /^AWS4-HMAC-SHA256 Credential=test-access-key\/(\d{8})\/auto\/s3\/aws4_request, SignedHeaders=([a-z0-9;-]+), Signature=[0-9a-f]{64}$/.exec(
      request.headers.authorization ?? ""
    ) ?? []
  const canonical = [
    request.method,
    request.url,
    "",
    ...names
      .split(";")
      .map((name) => `${name}:${String(request.headers[name])}`),
    "",
    names,
    sha256(body),
  ].join("\n")
  const text = [
    "AWS4-HMAC-SHA256",
    request.headers["x-amz-date"],
    `${day}/auto/s3/aws4_request`,
    sha256(canonical),
  ].join("\n")
  let key = Buffer.from(`AWS4${account.secretAccessKey}`)
  for (const part of [day, "auto", "s3", "aws4_request", text])
    key = createHmac("sha256", key).update(part).digest()
  return key.toString("hex")
}

async function listen(
  answer: (...exchange: Parameters<RequestListener>) => unknown
) {
  const server = createServer((...exchange) => {
    void answer(...exchange)
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  if (typeof address !== "object" || !address) throw new Error("no port")
  return {
    endpoint: `http://127.0.0.1:${address.port}`,
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}

const objects = new Map<
  string,
  { bytes: Buffer; type?: string; cache?: string }
>()
let requests = 0
let bucketServer: Awaited<ReturnType<typeof listen>>
let dataDir: string

const errorBody = (code: string) =>
  `<?xml version="1.0"?><Error><Code>${code}</Code><AccessKeyId>${account.accessKeyId}</AccessKeyId></Error>`

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "photo-store-"))
  bucketServer = await listen(async (request, response) => {
    requests += 1
    const body = await buffer(request)
    const now = Date.now()
    const date = String(request.headers["x-amz-date"])
    const sentAt = Date.parse(
      date.replace(
        /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,
        "$1-$2-$3T$4:$5:$6Z"
      )
    )
    const isSigned =
      request.headers["x-amz-content-sha256"] === sha256(body) &&
      Math.abs(now - sentAt) < 60_000 &&
      request.headers.authorization?.endsWith(
        `Signature=${expectedSignature(request, body)}`
      )
    if (!isSigned) {
      response.writeHead(403).end(errorBody("SignatureDoesNotMatch"))
      return
    }
    const path = request.url ?? ""
    if (request.method === "PUT") {
      objects.set(path, {
        bytes: body,
        type: request.headers["content-type"],
        cache: request.headers["cache-control"],
      })
      response.end()
      return
    }
    const found = objects.get(path)
    if (!found) {
      response.writeHead(404).end(errorBody("NoSuchKey"))
      return
    }
    response.setHeader("Content-Length", found.bytes.length)
    response.end(request.method === "HEAD" ? undefined : found.bytes)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.resetModules()
})

afterAll(async () => {
  bucketServer.close()
  await rm(dataDir, { recursive: true })
})

const stores: [string, () => PhotoStore][] = [
  ["disk", () => localPhotoStore(dataDir)],
  ["R2", () => r2PhotoStore({ ...account, endpoint: bucketServer.endpoint })],
]

const stored = async () => ({
  files: await readdir(dataDir, { recursive: true }),
  objects: [...objects.keys()],
  requests,
})

test.each(stores)("%s gives back what was put in", async (_, open) => {
  const store = open()
  const original = Buffer.from([0, 255, 1, 254])
  const small = Buffer.from("RIFF webp")
  await store.putOriginal(id, original)
  await store.putPhoto(file, small)
  await store.putPhoto(file, small)
  expect(Buffer.from((await store.readOriginal(id)) ?? [])).toEqual(original)
  expect(Buffer.from((await store.readPhoto(file)) ?? [])).toEqual(small)
  expect(await store.statPhoto(file)).toEqual({ size: small.length })
})

test.each(stores)(
  "%s keeps every byte of the largest photo",
  async (_, open) => {
    const store = open()
    const bytes = Buffer.alloc(maxPhotoBytes, "ảnh lớn")
    const largest = "a".repeat(32)
    await store.putOriginal(largest, bytes)
    const read = Buffer.from((await store.readOriginal(largest)) ?? [])
    expect(read.equals(bytes)).toBe(true)
  }
)

test.each(stores)(
  "%s answers null for what it does not have",
  async (_, open) => {
    const store = open()
    expect(await store.readOriginal("f".repeat(32))).toBeNull()
    expect(await store.readPhoto(`${id}-800.webp`)).toBeNull()
    expect(await store.statPhoto(`${id}-800.webp`)).toBeNull()
  }
)

test.each(stores)("%s never looks for a wrong name", async (_, open) => {
  const store = open()
  await mkdir(join(dataDir, "photos"), { recursive: true })
  await writeFile(join(dataDir, "secret"), "secret")
  await writeFile(join(dataDir, "photos", "secret"), "secret")
  const before = await stored()
  const bytes = Buffer.from("x")
  const names = [
    "",
    "secret",
    "../secret",
    "..\\secret",
    `../originals/${id}`,
    `${id}\n`,
    id.toUpperCase(),
    `${id}-0.webp`,
    `${id}-2401.webp`,
    `${id}-400.webp/../../secret`,
  ]
  await Promise.all(
    names.map(async (name) => {
      expect(await store.readOriginal(name)).toBeNull()
      expect(await store.readPhoto(name)).toBeNull()
      expect(await store.statPhoto(name)).toBeNull()
      await expect(store.putOriginal(name, bytes)).rejects.toThrow("photo name")
      await expect(store.putPhoto(name, bytes)).rejects.toThrow("photo name")
    })
  )
  expect(await store.readPhoto(id)).toBeNull()
  expect(await store.readOriginal(file)).toBeNull()
  expect(await stored()).toEqual(before)
})

test("the disk reads a folder in place of a photo as missing", async () => {
  const folder = `${id}-1200.webp`
  await mkdir(join(dataDir, "photos", folder), { recursive: true })
  const store = localPhotoStore(dataDir)
  expect(await store.readPhoto(folder)).toBeNull()
  expect(await store.statPhoto(folder)).toBeNull()
})

test("only the resized photo goes to R2 as webp that may be cached for ever", async () => {
  const store = r2PhotoStore({ ...account, endpoint: bucketServer.endpoint })
  await store.putOriginal(id, Buffer.from("original"))
  await store.putPhoto(file, Buffer.from("small"))
  expect(objects.get(`/test-bucket/photos/${file}`)).toEqual({
    bytes: Buffer.from("small"),
    type: "image/webp",
    cache: "public, max-age=31536000, immutable",
  })
  expect(objects.get(`/test-bucket/originals/${id}`)).toEqual({
    bytes: Buffer.from("original"),
    type: undefined,
    cache: undefined,
  })
})

test.each([
  {
    method: "GET",
    path: "/test.txt",
    headers: new Map([["range", "bytes=0-9"]]),
    body: "",
    signature:
      "f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
  },
  {
    method: "PUT",
    path: "/test%24file.text",
    headers: new Map([
      ["date", "Fri, 24 May 2013 00:00:00 GMT"],
      ["x-amz-storage-class", "REDUCED_REDUNDANCY"],
    ]),
    body: "Welcome to Amazon S3.",
    signature:
      "98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd",
  },
])(
  "signs the $method example that AWS published",
  ({ method, path, body, signature, headers }) => {
    const signed = signRequest({
      method,
      url: new URL(path, "https://examplebucket.s3.amazonaws.com"),
      headers: Object.fromEntries(headers),
      body: Buffer.from(body),
      now: new Date("2013-05-24T00:00:00Z"),
      region: "us-east-1",
      accessKeyId: "not-part-of-the-signature",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    })
    expect(signed.Authorization).toContain(`Signature=${signature}`)
  }
)

test("the default address is the account at Cloudflare, with 10 s to read and 120 s to write", async () => {
  const addresses: string[] = []
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    addresses.push(url instanceof URL ? url.href : "")
    return new Response("x")
  })
  const timeout = vi.spyOn(AbortSignal, "timeout")
  const store = r2PhotoStore(account)
  await store.readPhoto(file)
  await store.putPhoto(file, Buffer.from("x"))
  expect(addresses).toEqual(
    Array(2).fill(
      `https://test-account.r2.cloudflarestorage.com/test-bucket/photos/${file}`
    )
  )
  expect(timeout.mock.calls).toEqual([[10_000], [120_000]])
})

const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => error
  )

const secrets =
  /test-access-key|test-secret|AWS4-HMAC|Signature=|authorization/i

const failures = (
  store: PhotoStore,
  tries: ((store: PhotoStore) => Promise<unknown>)[]
) => Promise.all(tries.map((run) => failure(run(store))))

const safeError = expect.toSatisfy(
  (error: unknown) =>
    error instanceof Error &&
    error.name !== "AbortError" &&
    !secrets.test(`${error.message} ${error.stack} ${String(error.cause)}`)
)

const reads = [
  (store: PhotoStore) => store.readOriginal(id),
  (store: PhotoStore) => store.readPhoto(file),
]
const head = (store: PhotoStore) => store.statPhoto(file)
const writes = [
  (store: PhotoStore) => store.putOriginal(id, Buffer.from("x")),
  (store: PhotoStore) => store.putPhoto(file, Buffer.from("x")),
]

test.each([
  [
    403,
    "SignatureDoesNotMatch",
    [...reads, head, ...writes],
    "403 SignatureDoesNotMatch",
  ],
  [500, "InternalError", [...reads, head, ...writes], "500 InternalError"],
  [204, "", [...reads, head, ...writes], "204"],
  [302, "", [...reads, head, ...writes], "did not answer"],
  [404, "NoSuchBucket", [...reads, ...writes], "404 NoSuchBucket"],
  [404, "NoSuchKey", writes, "404 NoSuchKey"],
  [404, "", reads, "404"],
])("an answer %i %s of R2 is an error", async (status, code, tries, said) => {
  const server = await listen((request, response) => {
    request.resume()
    response
      .writeHead(status, { Location: "/elsewhere" })
      .end(code && errorBody(code))
  })
  const store = r2PhotoStore({ ...account, endpoint: server.endpoint })
  const errors = await failures(store, tries)
  expect(errors).toEqual(tries.map(() => safeError))
  expect(String(errors[0])).toContain(said)
  server.close()
})

test.each([
  ["never answers", () => {}],
  [
    "stops in the middle",
    (response: Parameters<RequestListener>[1]) => {
      response.writeHead(200, { "Content-Length": 10 })
      response.write("half")
    },
  ],
])("a server that %s is an error after the time limit", async (_, answer) => {
  const server = await listen((request, response) => {
    request.resume()
    answer(response)
  })
  const store = r2PhotoStore({
    ...account,
    endpoint: server.endpoint,
    readTimeoutMs: 200,
    writeTimeoutMs: 200,
  })
  const tries = [...reads, ...writes]
  expect(await failures(store, tries)).toEqual(tries.map(() => safeError))
  server.close()
})

test.each(["127.0.0.1", "localhost"])(
  "a server that is gone from %s is an error",
  async (host) => {
    const server = await listen(() => {})
    server.close()
    const endpoint = server.endpoint.replace("127.0.0.1", host)
    const store = r2PhotoStore({ ...account, endpoint })
    const tries = [...reads, head, ...writes]
    const errors = await failures(store, tries)
    expect(errors).toEqual(tries.map(() => safeError))
    expect(String(errors[0])).toContain("ECONNREFUSED")
  }
)

const r2 = {
  R2_ACCOUNT_ID: account.accountId,
  R2_BUCKET: account.bucket,
  R2_ACCESS_KEY_ID: account.accessKeyId,
  R2_SECRET_ACCESS_KEY: account.secretAccessKey,
}

async function readStore(values: Record<string, string | undefined>) {
  const unset = { DATA_DIR: undefined, R2_ENDPOINT: undefined }
  for (const [name, value] of Object.entries({
    DATABASE_URL: "postgres://nobody@localhost:1/none",
    ...unset,
    ...Object.fromEntries(Object.keys(r2).map((key) => [key, undefined])),
    ...values,
  }))
    vi.stubEnv(name, value)
  const { readPhotoStore } = await import("../env.server.ts")
  return readPhotoStore()
}

test.each([
  ["R2 alone", {}],
  ["R2 beside a folder", { DATA_DIR: "." }],
  ["R2 with the address of its bucket", { path: "/test-bucket" }],
])(
  "the environment picks %s",
  async (_, { path = "", ...values }: Record<string, string>) => {
    const store = await readStore({
      ...r2,
      R2_ENDPOINT: bucketServer.endpoint + path,
      ...values,
    })
    objects.clear()
    await store.putPhoto(file, Buffer.from("x"))
    expect([...objects.keys()]).toEqual([`/test-bucket/photos/${file}`])
  }
)

test.each([
  ["without R2", {}],
  [
    "with empty fields",
    {
      ...Object.fromEntries(Object.keys(r2).map((name) => [name, ""])),
      R2_ENDPOINT: "",
    },
  ],
])("the environment picks the folder %s", async (_, values) => {
  const before = requests
  const store = await readStore({ ...values, DATA_DIR: dataDir })
  const name = `${id}-1600.webp`
  await store.putPhoto(name, Buffer.from("x"))
  expect(await readdir(join(dataDir, "photos"))).toContain(name)
  expect(requests).toBe(before)
})

const folder = { DATA_DIR: "." }
test.each([
  ...Object.keys(r2).flatMap((name) => [
    { missing: [name], values: { ...r2, ...folder, [name]: "" } },
  ]),
  {
    missing: Object.keys(r2),
    values: { ...folder, R2_ENDPOINT: "https://r2.test" },
  },
  { missing: ["DATA_DIR"], values: {} },
  { missing: ["DATA_DIR"], values: { DATA_DIR: "" } },
  ...[
    "http://r2.test",
    "ftp://localhost",
    "http://localhost.r2.test",
    "r2.test",
  ].map((R2_ENDPOINT) => ({
    missing: ["R2_ENDPOINT"],
    values: { ...r2, R2_ENDPOINT },
  })),
  {
    missing: ["R2_ACCESS_KEY_ID"],
    values: { ...r2, R2_ACCESS_KEY_ID: "pasted\nkey" },
  },
])("refuses to start: $missing in $values", async ({ missing, values }) => {
  const output = vi.spyOn(console, "error").mockReturnValue()
  await expect(readStore(values)).rejects.toThrow(
    "Invalid environment variables"
  )
  const text = JSON.stringify(output.mock.calls)
  const named = [...Object.keys(r2), "R2_ENDPOINT", "DATA_DIR"].filter((name) =>
    text.includes(`"${name}"`)
  )
  expect(named).toEqual(missing)
  expect(text).not.toMatch(/test-access-key|test-secret|pasted/)
})

test.each([
  "https://r2.test",
  "http://localhost:9000",
  "http://127.0.0.1:9000",
])("accepts %s as the address of R2", async (R2_ENDPOINT) => {
  await expect(readStore({ ...r2, R2_ENDPOINT })).resolves.toBeDefined()
})
