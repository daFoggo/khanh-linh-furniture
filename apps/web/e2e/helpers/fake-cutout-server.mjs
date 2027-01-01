import { createServer } from "node:http"
import { deflateSync } from "node:zlib"

const port = Number(process.env.CUTOUT_PORT ?? "4188")
const expectedToken = process.env.CUTOUT_TOKEN ?? ""

function crc32(data) {
  let crc = 0xff_ff_ff_ff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xed_b8_83_20 : 0)
    }
  }
  return (crc ^ 0xff_ff_ff_ff) >>> 0
}

function pngChunk(type, payload) {
  const head = Buffer.from(type, "ascii")
  const length = Buffer.alloc(4)
  length.writeUInt32BE(payload.length, 0)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head, payload])), 0)
  return Buffer.concat([length, head, payload, crc])
}

function readPngSize(bytes) {
  if (bytes.length < 24) return { width: 400, height: 400 }
  const signature = bytes.subarray(0, 8).toString("latin1")
  if (signature !== "\u0089PNG\r\n\u001A\n") {
    return { width: 400, height: 400 }
  }
  const width = Math.max(16, Math.min(800, bytes.readUInt32BE(16)))
  const height = Math.max(16, Math.min(800, bytes.readUInt32BE(20)))
  return { width, height }
}

function makeCutoutPng(width, height) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  const x0 = Math.floor(width * 0.15)
  const x1 = Math.ceil(width * 0.85)
  const y0 = Math.floor(height * 0.2)
  const y1 = Math.ceil(height * 0.88)

  const rowStride = 1 + width * 4
  const raw = Buffer.alloc(rowStride * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowStride
    raw[rowStart] = 0
    if (y >= y0 && y < y1) {
      for (let x = x0; x < x1; x += 1) {
        const px = rowStart + 1 + x * 4
        raw[px] = 160
        raw[px + 1] = 104
        raw[px + 2] = 62
        raw[px + 3] = 255
      }
    }
  }

  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ])
}

const server = createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" })
    res.end('{"ok":true}')
    return
  }
  if (req.method !== "POST") {
    res.writeHead(405)
    res.end("method not allowed")
    return
  }
  if (
    expectedToken &&
    req.headers.authorization !== `Bearer ${expectedToken}`
  ) {
    res.writeHead(401)
    res.end("unauthorized")
    return
  }
  const chunks = []
  req.on("data", (chunk) => chunks.push(chunk))
  req.on("end", () => {
    const input = Buffer.concat(chunks)
    const { width, height } = readPngSize(input)
    const png = makeCutoutPng(width, height)
    res.writeHead(200, {
      "Content-Type": "image/png",
      "Content-Length": String(png.length),
    })
    res.end(png)
  })
})

server.listen(port, "127.0.0.1")
