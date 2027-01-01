import { createHash, createHmac, randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

import { isPhotoFile, photoIdPattern } from "./photo-sizes.ts"

export type PhotoStore = {
  putOriginal: (id: string, bytes: Uint8Array) => Promise<void>
  readOriginal: (id: string) => Promise<Uint8Array | null>
  putPhoto: (file: string, bytes: Uint8Array) => Promise<void>
  readPhoto: (file: string) => Promise<Uint8Array | null>
  statPhoto: (file: string) => Promise<{ size: number } | null>
}

type Files = {
  put: (
    key: string,
    bytes: Uint8Array,
    headers?: Record<string, string>
  ) => Promise<void>
  read: (key: string) => Promise<Uint8Array | null>
  size: (key: string) => Promise<{ size: number } | null>
}

const photoHeaders = {
  "Content-Type": "image/webp",
  "Cache-Control": "public, max-age=31536000, immutable",
}

const isOriginal = (id: string) => photoIdPattern.test(id)

function withSafeNames({ put, read, size }: Files): PhotoStore {
  return {
    putOriginal: async (id, bytes) => {
      if (!isOriginal(id)) throw new Error("not a photo name")
      await put(`originals/${id}`, bytes)
    },
    readOriginal: async (id) =>
      isOriginal(id) ? read(`originals/${id}`) : null,
    putPhoto: async (file, bytes) => {
      if (!isPhotoFile(file)) throw new Error("not a photo name")
      await put(`photos/${file}`, bytes, photoHeaders)
    },
    readPhoto: async (file) =>
      isPhotoFile(file) ? read(`photos/${file}`) : null,
    statPhoto: async (file) =>
      isPhotoFile(file) ? size(`photos/${file}`) : null,
  }
}

async function writeWhole(file: string, bytes: Uint8Array) {
  const partial = `${file}.${randomUUID()}`
  try {
    await writeFile(partial, bytes)
    await rename(partial, file)
  } catch (error) {
    const isTaken =
      error instanceof Error && "code" in error && error.code === "EPERM"
    if (!isTaken || !existsSync(file)) throw error
  } finally {
    await rm(partial, { force: true })
  }
}

function nullWhenMissing(error: unknown) {
  if (
    error instanceof Error &&
    "code" in error &&
    (error.code === "ENOENT" ||
      error.code === "ENOTDIR" ||
      error.code === "EISDIR")
  )
    return null
  throw error
}

export const localPhotoStore = (dataDir: string) =>
  withSafeNames({
    put: async (key, bytes) => {
      const path = join(dataDir, key)
      await mkdir(dirname(path), { recursive: true })
      await writeWhole(path, bytes)
    },
    read: (key) => readFile(join(dataDir, key)).catch(nullWhenMissing),
    size: async (key) => {
      const info = await stat(join(dataDir, key)).catch(nullWhenMissing)
      return info?.isFile() ? { size: info.size } : null
    },
  })

const sha256 = (data: string | Uint8Array) =>
  createHash("sha256").update(data).digest("hex")

const hmac = (key: string | Uint8Array, data: string) =>
  createHmac("sha256", key).update(data).digest()

export function signRequest({
  method,
  url,
  headers,
  body,
  now,
  region,
  accessKeyId,
  secretAccessKey,
}: {
  method: string
  url: URL
  headers: Record<string, string>
  body: Uint8Array
  now: Date
  region: string
  accessKeyId: string
  secretAccessKey: string
}) {
  const time = now.toISOString().replaceAll(/[-:]|\.\d+/g, "")
  const day = time.slice(0, 8)
  const bodyHash = sha256(body)
  const amazon = { "x-amz-content-sha256": bodyHash, "x-amz-date": time }
  const signed = new Map(
    Object.entries({ ...headers, ...amazon, host: url.host }).map(
      ([name, value]) => [name.toLowerCase(), value]
    )
  )
  const names = [...signed.keys()].toSorted()
  const signedHeaders = names.join(";")
  const canonical = [
    method,
    url.pathname,
    "",
    ...names.map((name) => `${name}:${signed.get(name)}`),
    "",
    signedHeaders,
    bodyHash,
  ].join("\n")
  const scope = `${day}/${region}/s3/aws4_request`
  const text = ["AWS4-HMAC-SHA256", time, scope, sha256(canonical)].join("\n")
  const key = [region, "s3", "aws4_request"].reduce(
    hmac,
    hmac(`AWS4${secretAccessKey}`, day)
  )
  const signature = hmac(key, text).toString("hex")
  return {
    ...headers,
    ...amazon,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  }
}

export function r2PhotoStore({
  accountId,
  bucket,
  accessKeyId,
  secretAccessKey,
  endpoint = `https://${accountId}.r2.cloudflarestorage.com`,
  readTimeoutMs = 10_000,
  writeTimeoutMs = 120_000,
}: {
  accountId: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  endpoint?: string
  readTimeoutMs?: number
  writeTimeoutMs?: number
}) {
  const { origin } = new URL(endpoint)

  async function exchange(
    method: "GET" | "HEAD" | "PUT",
    key: string,
    content?: Uint8Array,
    headers: Record<string, string> = {}
  ) {
    const url = new URL(`/${bucket}/${key}`, origin)
    const body = new Uint8Array(content ?? [])
    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Accept-Encoding": "identity",
          ...signRequest({
            method,
            url,
            headers,
            body,
            now: new Date(),
            region: "auto",
            accessKeyId,
            secretAccessKey,
          }),
        },
        ...(content && { body }),
        redirect: "error",
        signal: AbortSignal.timeout(content ? writeTimeoutMs : readTimeoutMs),
      })
      return { response, bytes: new Uint8Array(await response.arrayBuffer()) }
    } catch (error) {
      const cause = (error instanceof Error && error.cause) || error
      const reason =
        cause instanceof AggregateError ? cause.errors.join(", ") : cause
      throw new Error(`R2 did not answer ${method} ${key}: ${String(reason)}`, {
        cause: error,
      })
    }
  }

  async function send(...request: Parameters<typeof exchange>) {
    const [method, key] = request
    const { response, bytes } = await exchange(...request)
    if (response.status === 200) return { response, bytes }
    const code = /<Code>(\w+)<\/Code>/.exec(
      new TextDecoder().decode(bytes)
    )?.[1]
    const isMissing =
      response.status === 404 &&
      (method === "HEAD" || (method === "GET" && code === "NoSuchKey"))
    if (isMissing) return null
    throw new Error(
      `R2 answered ${method} ${key} with ${[response.status, code].filter(Boolean).join(" ")}`
    )
  }

  return withSafeNames({
    put: async (key, bytes, headers) => {
      await send("PUT", key, bytes, headers)
    },
    read: async (key) => (await send("GET", key))?.bytes ?? null,
    size: async (key) => {
      const found = await send("HEAD", key)
      if (!found) return null
      const length = found.response.headers.get("Content-Length")
      if (length === null) throw new Error(`R2 gave no size for ${key}`)
      return { size: Number(length) }
    },
  })
}
