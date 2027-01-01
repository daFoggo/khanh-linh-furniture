export const maxPhotoBytes = 25 * 1024 * 1024

const steps = [400, 800, 1200, 1600, 2400]
const widest = 2400
export const photoIdPattern = /^[0-9a-f]{32}$/
const photoFilePattern = /^[0-9a-f]{32}-([1-9]\d{0,3})\.webp$/

export const photoWidths = (original: number) => [
  ...steps.filter((width) => width < original),
  ...(original <= widest ? [original] : []),
]

export const photoFile = (id: string, width: number) => `${id}-${width}.webp`

export const photoUrl = (id: string, width: number) =>
  `/anh/${photoFile(id, width)}` as const

export const shareSize = { width: 1200, height: 630 }
export type SharePath = `/anh/chia-se/${string}.jpg`

export function isPhotoFile(file: string) {
  const match = photoFilePattern.exec(file)
  return match !== null && Number(match[1]) <= widest
}
