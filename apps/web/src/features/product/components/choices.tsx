import type { ShopProduct } from "@workspace/db/shop"
import {
  Choice,
  ChoiceGroup,
  ChoiceNote,
} from "@workspace/ui/components/choice"
import { Note, NoteStatus } from "@workspace/ui/components/facts"
import { FieldLegend } from "@workspace/ui/components/field"
import { Swatch } from "@workspace/ui/components/swatch"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useId, useState } from "react"

import { ProductPhoto } from "@/components/product-photo"
import { m } from "@/paraglide/messages"
import { changeColour, pick } from "../view"
import type { Choice as Chosen, Picked } from "../view"

const saidByItsName = ""

const list = new Intl.ListFormat("vi", { type: "conjunction" })

export function Choices({
  product,
  picked: { colour, size, sizes },
  onChoose,
}: {
  product: ShopProduct
  picked: Picked
  onChoose: (choice: Chosen) => void
}) {
  const reason = useId()
  const [lostSize, setLostSize] = useState<string>()
  const unsold = sizes.filter(({ isSold }) => !isSold)
  const colourName = colour?.name.toLowerCase() ?? ""
  const hasPhotos = product.colours.some(({ photo }) => photo)

  const chooseColour = (value: string) => {
    const before = { colour: colour?.id, size: size.id }
    const next = changeColour(product, before, Number(value))
    setLostSize(next.lostSize)
    onChoose(next.choice)
  }
  const chooseSize = (value: string) => {
    setLostSize(undefined)
    onChoose({ colour: colour?.id, size: Number(value) })
  }

  return (
    <>
      {colour && product.colours.length > 1 && (
        <ChoiceGroup
          name="mau"
          value={String(colour.id)}
          onValueChange={chooseColour}
        >
          <FieldLegend>
            {hasPhotos
              ? m.product_colour_chosen({ colour: colourName })
              : m.product_colour()}
          </FieldLegend>
          {product.colours.map(({ id, name, hex, photo }) =>
            hasPhotos ? (
              <Choice key={id} variant="photo" value={String(id)} title={name}>
                {photo ? (
                  <ProductPhoto
                    photo={{ ...photo, alt: saidByItsName }}
                    sizes="4rem"
                  />
                ) : (
                  <Swatch color={hex} />
                )}
                <VisuallyHidden>{name}</VisuallyHidden>
              </Choice>
            ) : (
              <Choice key={id} value={String(id)}>
                <Swatch color={hex} />
                {name}
              </Choice>
            )
          )}
        </ChoiceGroup>
      )}
      {sizes.length > 1 && (
        <div className="flex flex-col gap-2">
          <ChoiceGroup
            name="co"
            value={String(size.id)}
            onValueChange={chooseSize}
            aria-describedby={unsold.length > 0 ? reason : undefined}
          >
            <FieldLegend>{m.product_size_name()}</FieldLegend>
            {sizes.map(({ id, name, isSold }) => (
              <Choice key={id} value={String(id)} disabled={!isSold}>
                {name}
                {!isSold && (
                  <ChoiceNote>{m.product_not_in_colour()}</ChoiceNote>
                )}
              </Choice>
            ))}
          </ChoiceGroup>
          {unsold.length > 0 && (
            <Note id={reason} className="sr-only">
              {m.product_unsold_sizes({
                colour: colourName,
                sizes: list.format(unsold.map(({ name }) => name)),
              })}
            </Note>
          )}
          <NoteStatus>
            {lostSize &&
              m.product_size_changed({
                colour: colourName,
                before: lostSize,
                after: size.name,
              })}
          </NoteStatus>
        </div>
      )}
    </>
  )
}

export const choiceOf = (product: ShopProduct, choice: Chosen) => {
  const { colour, size } = pick(product, choice)
  return {
    mau: product.colours.length > 1 ? colour?.id : undefined,
    co: product.sizes.length > 1 ? size.id : undefined,
  }
}

export const hasChoice = ({ colours, sizes }: ShopProduct) =>
  colours.length > 1 || sizes.length > 1
