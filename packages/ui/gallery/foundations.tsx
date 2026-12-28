import { cn } from "@workspace/ui/lib/utils"

import { Block } from "./block"

const surfaces = [
  ["background", "bg-background text-foreground"],
  ["muted", "bg-muted text-muted-foreground"],
  ["accent", "bg-accent text-accent-foreground"],
  ["primary", "bg-primary text-primary-foreground"],
  ["primary-hover", "bg-primary-hover text-primary-foreground"],
  ["primary-active", "bg-primary-active text-primary-foreground"],
  ["inverse", "bg-inverse text-inverse-foreground"],
  ["inverse, chữ phụ", "bg-inverse text-inverse-muted"],
  ["inverse-hover", "bg-inverse-hover text-inverse-foreground"],
  ["destructive", "bg-background text-destructive"],
] as const

const marks = [
  ["like", "bg-like"],
  ["mark", "bg-mark"],
  ["success", "bg-success"],
  ["photo", "bg-photo"],
  ["input", "bg-input"],
  ["border", "bg-border"],
] as const

const tones = [
  ["sky", "tone-sky"],
  ["blush", "tone-blush"],
  ["butter", "tone-butter"],
  ["leaf", "tone-leaf"],
] as const

const sizes = [
  ["display", "text-display"],
  ["heading", "text-heading"],
  ["title", "text-title"],
  ["3xl", "text-3xl leading-tight font-semibold"],
  ["2xl", "text-2xl leading-tight font-semibold"],
  ["lg", "text-lg leading-snug font-semibold"],
  ["base", "text-base"],
  ["sm", "text-sm text-muted-foreground"],
  ["xs", "text-xs"],
] as const

const corners = [
  ["lg", "rounded-lg"],
  ["xl", "rounded-xl"],
  ["tile", "rounded-tile corner"],
  ["card", "rounded-card corner"],
  ["panel", "rounded-panel corner"],
] as const

const controls = [
  ["control-sm", "control-sm"],
  ["control", "control"],
  ["control-lg", "control-lg"],
] as const

const spaces = [
  ["pad", "w-pad"],
  ["bleed", "w-bleed"],
  ["inset", "w-inset"],
  ["inset-sm", "w-inset-sm"],
  ["gap", "w-gap"],
  ["head", "w-head"],
  ["top", "w-top"],
  ["sec", "w-sec"],
] as const

const shapes = [
  ["circle", "shape-circle"],
  ["cookie4", "shape-cookie4"],
  ["cookie6", "shape-cookie6"],
  ["cookie9", "shape-cookie9"],
  ["cookie12", "shape-cookie12"],
  ["sunny", "shape-sunny"],
  ["clover", "shape-clover"],
  ["flower", "shape-flower"],
  ["pentagon", "shape-pentagon"],
  ["gem", "shape-gem"],
] as const

const grid = "grid grid-cols-2 gap-gap md:grid-cols-3 lg:grid-cols-5"

export function Foundations() {
  return (
    <>
      <Block id="mau-sac" title="Màu">
        <div className={grid}>
          {surfaces.map(([name, look]) => (
            <p
              key={name}
              className={cn(
                look,
                "flex min-h-24 items-end rounded-tile border p-4 font-semibold wrap-anywhere"
              )}
            >
              {name}
            </p>
          ))}
          {marks.map(([name, look]) => (
            <p key={name} className="flex items-center gap-3 font-semibold">
              <span className={cn(look, "size-8 shrink-0 rounded-full")} />
              {name}
            </p>
          ))}
        </div>
        <div className="grid gap-gap md:grid-cols-4">
          {tones.map(([name, tone]) => (
            <div
              key={name}
              className={cn(tone, "overflow-hidden rounded-tile")}
            >
              <p className="bg-tone p-4 font-semibold">{name}</p>
              <p className="bg-tone-2 p-4">{name} 2</p>
              <p className="bg-tone-3 p-4">{name} 3</p>
            </div>
          ))}
        </div>
      </Block>
      <Block id="chu" title="Chữ">
        {sizes.map(([name, look]) => (
          <p key={name} data-size={name} className={look}>
            Ghế ấm cho góc nhỏ, bền để dùng lâu
          </p>
        ))}
        <p className="text-lg font-bold tabular-nums">
          16.900.000 ₫<br />
          11.111.111 ₫
        </p>
      </Block>
      <Block id="goc" title="Góc">
        <div className={grid}>
          {corners.map(([name, look]) => (
            <p
              key={name}
              data-corner={name}
              className={cn(
                look,
                "flex min-h-32 items-center justify-center bg-muted font-semibold"
              )}
            >
              {name}
            </p>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-gap">
          {controls.map(([name, look]) => (
            <p
              key={name}
              data-control={name}
              className={cn(
                look,
                "flex items-center rounded-control bg-muted px-6 font-semibold"
              )}
            >
              {name}
            </p>
          ))}
        </div>
      </Block>
      <Block id="khoang-cach" title="Khoảng cách">
        {spaces.map(([name, width]) => (
          <p key={name} className="flex items-center gap-4">
            <span
              data-space={name}
              className={cn(width, "h-4 shrink-0 bg-primary")}
            />
            {name}
          </p>
        ))}
      </Block>
      <Block id="hinh" title="Hình">
        <div className={grid}>
          {shapes.map(([name, shape]) => (
            <div key={name} className="flex flex-col items-center gap-3">
              <div data-shape className={cn(shape, "size-24 bg-foreground")} />
              <p>{name}</p>
            </div>
          ))}
        </div>
      </Block>
    </>
  )
}
