export type Tone = "sky" | "blush" | "butter" | "leaf"

/* The class goes on a parent. What is inside takes bg-tone, bg-tone-2 and bg-tone-3; without a tone they are grey. */
export const tones: Record<Tone, string> = {
  sky: "tone-sky",
  blush: "tone-blush",
  butter: "tone-butter",
  leaf: "tone-leaf",
}
