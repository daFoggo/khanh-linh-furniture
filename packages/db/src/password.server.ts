import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"

const maxRunning = 2
const maxWaiting = 20
const cost = { N: 2 ** 16, r: 8, p: 2 }
const length = 32

export class HashQueueFull extends Error {
  override name = "HashQueueFull"
}

let running = 0
const waiting: (() => void)[] = []

async function inTurn<T>(run: () => Promise<T>) {
  if (running < maxRunning) running += 1
  else if (waiting.length >= maxWaiting) throw new HashQueueFull()
  else await new Promise<void>((resolve) => waiting.push(resolve))
  try {
    return await run()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else running -= 1
  }
}

const derive = (password: string, salt: Buffer, { N, r, p }: typeof cost) =>
  inTurn(
    () =>
      new Promise<Buffer>((resolve, reject) => {
        scrypt(
          password.normalize("NFC"),
          salt,
          length,
          { N, r, p, maxmem: 256 * N * r },
          (error, key) => (error ? reject(error) : resolve(key))
        )
      })
  )

const write = ({ N, r, p }: typeof cost, salt: Buffer, key: Buffer) =>
  ["scrypt", N, r, p, salt.toString("hex"), key.toString("hex")].join("$")

const nobody = write(cost, Buffer.alloc(16), Buffer.alloc(length))

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return write(cost, salt, await derive(password, salt, cost))
}

export async function checkPassword(password: string, stored = nobody) {
  const [, N, r, p, salt = "", key = ""] = stored.split("$")
  const found = await derive(password, Buffer.from(salt, "hex"), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  })
  return timingSafeEqual(found, Buffer.from(key, "hex"))
}
