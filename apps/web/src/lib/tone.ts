import type { Tone } from "@workspace/ui/lib/tone"

const tints: Tone[] = ["sky", "blush", "butter", "leaf"]

export const toneOf = (tint: string | null) =>
  tints.find((tone) => tone === tint)
