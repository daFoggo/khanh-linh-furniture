import { useRef, useState } from "react"
import type { KeyboardEvent, PointerEvent } from "react"

import { moveCrop, resizeCrop } from "@workspace/ui/lib/crop"
import type { CropBox, CropCorner } from "@workspace/ui/lib/crop"
import { cn } from "@workspace/ui/lib/utils"

export type CropFrameLabels = {
  frame: string
  nw: string
  ne: string
  sw: string
  se: string
}

type DragState = {
  mode: "move" | CropCorner
  pointerId: number
  startX: number
  startY: number
  startBox: CropBox
  rectWidth: number
  rectHeight: number
}

const cornerHandles: { corner: CropCorner; className: string }[] = [
  {
    corner: "nw",
    className:
      "top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize",
  },
  {
    corner: "ne",
    className:
      "top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize",
  },
  {
    corner: "sw",
    className:
      "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize",
  },
  {
    corner: "se",
    className:
      "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize",
  },
]

function keyDelta(event: KeyboardEvent): [number, number] | null {
  const step = event.shiftKey ? 50 : 10
  switch (event.key) {
    case "ArrowLeft":
      return [-step, 0]
    case "ArrowRight":
      return [step, 0]
    case "ArrowUp":
      return [0, -step]
    case "ArrowDown":
      return [0, step]
    default:
      return null
  }
}

/* Interactive permille crop rectangle (0..1000) drawn on top of a photo. Keeps aspect ratio via width/height before the image arrives. */
function CropFrame({
  src,
  width,
  height,
  alt,
  value,
  labels,
  disabled = false,
  className,
  onChange,
}: {
  src: string
  width: number
  height: number
  alt: string
  value: CropBox
  labels: CropFrameLabels
  disabled?: boolean
  className?: string
  onChange: (next: CropBox) => void
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<DragState | null>(null)

  const beginDrag = (
    event: PointerEvent<HTMLElement>,
    mode: "move" | CropCorner
  ) => {
    if (disabled || event.button !== 0) return
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startBox: value,
      rectWidth: rect.width,
      rectHeight: rect.height,
    })
  }

  const updateDrag = (event: PointerEvent<HTMLElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = ((event.clientX - drag.startX) / drag.rectWidth) * 1000
    const dy = ((event.clientY - drag.startY) / drag.rectHeight) * 1000
    onChange(
      drag.mode === "move"
        ? moveCrop(drag.startBox, dx, dy)
        : resizeCrop(drag.startBox, drag.mode, dx, dy)
    )
  }

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setDrag(null)
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLElement>,
    mode: "move" | CropCorner
  ) => {
    if (disabled) return
    const delta = keyDelta(event)
    if (!delta) return
    event.preventDefault()
    event.stopPropagation()
    const [dx, dy] = delta
    onChange(
      mode === "move"
        ? moveCrop(value, dx, dy)
        : resizeCrop(value, mode, dx, dy)
    )
  }

  const left = `${value.x / 10}%`
  const top = `${value.y / 10}%`
  const boxWidth = `${value.width / 10}%`
  const boxHeight = `${value.height / 10}%`
  const rightInset = `${(1000 - value.x - value.width) / 10}%`
  const bottomInset = `${(1000 - value.y - value.height) / 10}%`

  return (
    <div
      className={cn(
        "flex w-full items-center justify-center overflow-hidden rounded-tile bg-tone p-6",
        className
      )}
    >
      <div
        ref={stageRef}
        className="relative max-h-[min(52vh,26rem)] max-w-full touch-none select-none"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div className="relative size-full overflow-hidden">
          <img
            src={src}
            width={width}
            height={height}
            alt={alt}
            draggable={false}
            className="block size-full object-contain"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 bg-foreground/50"
            style={{ height: top }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-foreground/50"
            style={{ height: bottomInset }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 bg-foreground/50"
            style={{ top, bottom: bottomInset, width: left }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bg-foreground/50"
            style={{ top, bottom: bottomInset, width: rightInset }}
          />
        </div>

        <div
          data-slot="crop-frame"
          role="group"
          aria-label={labels.frame}
          tabIndex={disabled ? -1 : 0}
          onPointerDown={(event) => beginDrag(event, "move")}
          onPointerMove={updateDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={(event) => handleKeyDown(event, "move")}
          className={cn(
            "absolute cursor-move border-2 border-primary outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring",
            disabled && "cursor-not-allowed opacity-70"
          )}
          style={{ left, top, width: boxWidth, height: boxHeight }}
        >
          <span
            data-slot="crop-guide"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-background/50"
          />
          <span
            data-slot="crop-guide"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-background/50"
          />
          <span
            data-slot="crop-guide"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-background/50"
          />
          <span
            data-slot="crop-guide"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-background/50"
          />

          {cornerHandles.map(({ corner, className: handleClass }) => (
            <button
              key={corner}
              type="button"
              disabled={disabled}
              aria-label={labels[corner]}
              onPointerDown={(event) => beginDrag(event, corner)}
              onPointerMove={updateDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(event) => handleKeyDown(event, corner)}
              className={cn(
                "absolute flex size-9 touch-none items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed",
                handleClass
              )}
            >
              <span
                aria-hidden="true"
                className="size-3.5 rounded-full border-2 border-primary bg-background"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export { CropFrame }
