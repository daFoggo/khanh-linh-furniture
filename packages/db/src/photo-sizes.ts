const steps = [400, 800, 1200, 1600, 2400]
const widest = 2400

export const photoWidths = (original: number) => [
  ...steps.filter((width) => width < original),
  ...(original <= widest ? [original] : []),
]

export const photoFile = (id: string, width: number) => `${id}-${width}.webp`
