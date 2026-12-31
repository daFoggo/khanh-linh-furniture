import { IconMessageCircle, IconRuler2, IconTruck } from "@tabler/icons-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Choice,
  ChoiceGroup,
  ChoiceNote,
} from "@workspace/ui/components/choice"
import { Cutout } from "@workspace/ui/components/cutout"
import { Dock, DockTitle } from "@workspace/ui/components/dock"
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@workspace/ui/components/drawer"
import {
  Fact,
  Facts,
  Note,
  NoteStatus,
  Point,
  Points,
  PointTitle,
} from "@workspace/ui/components/facts"
import { FieldLegend } from "@workspace/ui/components/field"
import {
  Photo,
  PhotoCaption,
  PhotoFigure,
} from "@workspace/ui/components/photo"
import {
  ProductGallery,
  ProductGalleryCaption,
  ProductGallerySlide,
  ProductGalleryStage,
  ProductGalleryThumb,
  ProductGalleryThumbs,
} from "@workspace/ui/components/product-gallery"
import { Swatch } from "@workspace/ui/components/swatch"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useRef, useState } from "react"

import { Block } from "./block"
import tallChair from "./img/ghe-doc.webp"
import roomChair from "./img/ghe-trong-phong.webp"
import squareSofa from "./img/sofa-vuong.webp"

const mossGreen = "#3c4a35"
const colours = [
  { name: "Caramel", hex: "#a9692c" },
  { name: "Kem", hex: "#f5efe2" },
  { name: "Xanh rêu đậm phối chỉ nổi màu đồng", hex: mossGreen },
]

const sofa = (alt: string) => (
  <Cutout
    src={squareSofa}
    alt={alt}
    width={640}
    height={640}
    frame={{ x: 60, y: 374, width: 880, height: 526 }}
  />
)
const chair = (alt: string) => (
  <Cutout
    src={tallChair}
    alt={alt}
    width={440}
    height={560}
    frame={{ x: 0, y: 0, width: 1000, height: 1000 }}
  />
)
const room = (alt: string) => (
  <Photo src={roomChair} alt={alt} width={640} height={640} />
)

export function Choices() {
  const [colour, setColour] = useState("Caramel")
  const [shown, setShown] = useState("Nghệ")
  const [size, setSize] = useState("1m8")
  const ask = useRef<HTMLButtonElement>(null)
  return (
    <Block id="lua-chon" title="Chọn màu, cỡ và ảnh món">
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <ProductGallery tone="sky" photosKey={colour} className="h-120">
          <ProductGalleryStage>
            <ProductGallerySlide>{sofa(`Sofa ${colour}`)}</ProductGallerySlide>
            <ProductGallerySlide align="top">
              {chair("Ghế ăn")}
            </ProductGallerySlide>
            <ProductGallerySlide>
              {room("Ghế trong phòng")}
              <ProductGalleryCaption>Ảnh chụp màu kem</ProductGalleryCaption>
            </ProductGallerySlide>
          </ProductGalleryStage>
          <Badge variant="sale">-30%</Badge>
          <ProductGalleryThumbs aria-label="Góc chụp">
            <ProductGalleryThumb index={0} aria-label="Ảnh 1">
              {sofa("")}
            </ProductGalleryThumb>
            <ProductGalleryThumb index={1} aria-label="Ảnh 2">
              {chair("")}
            </ProductGalleryThumb>
            <ProductGalleryThumb index={2} aria-label="Ảnh 3">
              {room("")}
            </ProductGalleryThumb>
          </ProductGalleryThumbs>
        </ProductGallery>
        <div className="flex min-w-0 flex-col gap-6">
          <ChoiceGroup value={colour} onValueChange={setColour}>
            <FieldLegend>Màu</FieldLegend>
            {colours.map(({ name, hex }) => (
              <Choice key={name} value={name}>
                <Swatch color={hex} />
                {name}
              </Choice>
            ))}
          </ChoiceGroup>
          <ChoiceGroup value={shown} onValueChange={setShown}>
            <FieldLegend>Màu: {shown.toLowerCase()}</FieldLegend>
            {["Nghệ", "Than"].map((name) => (
              <Choice key={name} variant="photo" value={name} title={name}>
                {sofa("")}
                <VisuallyHidden>{name}</VisuallyHidden>
              </Choice>
            ))}
            <Choice variant="photo" value="Rêu" title="Rêu" disabled>
              <Swatch color={mossGreen} />
              <VisuallyHidden>Rêu</VisuallyHidden>
            </Choice>
          </ChoiceGroup>
          <ChoiceGroup value={size} onValueChange={setSize}>
            <FieldLegend>Cỡ</FieldLegend>
            <Choice value="1m8">1m8</Choice>
            <Choice value="2m2" disabled>
              2m2<ChoiceNote>Không có ở màu này</ChoiceNote>
            </Choice>
            <Choice value="2m4">2m4</Choice>
          </ChoiceGroup>
          <Points>
            <Point icon={<IconRuler2 aria-hidden="true" />}>
              Rộng 180 × sâu 90 × cao 80 cm
            </Point>
            <Point icon={<IconTruck aria-hidden="true" />}>
              <PointTitle>Có sẵn</PointTitle>
              Miễn phí giao và lắp trong nội thành.
            </Point>
          </Points>
          <div className="flex flex-col gap-3">
            <Button ref={ask} size="lg">
              <IconMessageCircle data-icon="inline-start" aria-hidden="true" />
              Hỏi qua Zalo
            </Button>
            <Note>Khi chốt đơn qua Zalo, cọc 30%.</Note>
            <NoteStatus>Đã chép thông tin món.</NoteStatus>
          </div>
          <Drawer showSwipeHandle>
            <DrawerTrigger render={<Button variant="secondary" />}>
              Xem nhanh
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Sofa Nghệ 2 chỗ</DrawerTitle>
              </DrawerHeader>
              <DrawerBody>13.900.000 ₫</DrawerBody>
              <DrawerFooter>
                <Button>Hỏi qua Zalo</Button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <PhotoFigure className="aspect-4/3">
          {room("Ghế bành Thu")}
          <PhotoCaption>Ảnh chụp màu kem</PhotoCaption>
        </PhotoFigure>
        <PhotoFigure surface="tile" className="aspect-4/3">
          {room("Ghế bành Thu, chụp gần")}
          <PhotoCaption>Chân gỗ</PhotoCaption>
        </PhotoFigure>
        <Facts>
          <Fact label="Chất liệu">Da bò, khung gỗ sồi</Fact>
          <Fact label="Tải trọng">300 kg</Fact>
          <Fact label="Mã món">KL-0045</Fact>
        </Facts>
      </div>
      <Dock aria-label="Hỏi nhanh" after={ask}>
        <div className="min-w-0 flex-1">
          <DockTitle>Sofa Nghệ 2 chỗ</DockTitle>
          <Note>Caramel, 1m8</Note>
        </div>
        <Button>Hỏi qua Zalo</Button>
      </Dock>
    </Block>
  )
}
