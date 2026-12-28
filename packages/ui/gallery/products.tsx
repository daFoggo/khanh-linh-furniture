import { IconHeart } from "@tabler/icons-react"
import { Badge } from "@workspace/ui/components/badge"
import {
  ColourDots,
  ColourDotsMore,
} from "@workspace/ui/components/colour-dots"
import { Cutout } from "@workspace/ui/components/cutout"
import { Photo } from "@workspace/ui/components/photo"
import {
  Price,
  PriceFrom,
  PriceNow,
  PriceWas,
} from "@workspace/ui/components/price"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import {
  ProductTile,
  ProductTileActions,
  ProductTileMedia,
  ProductTileMeta,
  ProductTileQuickView,
  ProductTileTitle,
} from "@workspace/ui/components/product-tile"
import { Swatch } from "@workspace/ui/components/swatch"
import { Toggle } from "@workspace/ui/components/toggle"
import type { Tone } from "@workspace/ui/lib/tone"
import type { ReactNode } from "react"

import { Block } from "./block"
import hangingLamp from "./img/den-treo.webp"
import tallChair from "./img/ghe-doc.webp"
import roomChair from "./img/ghe-trong-phong.webp"
import squareChair from "./img/ghe-vuong.webp"
import longSofa from "./img/sofa-ngang.webp"
import squareSofa from "./img/sofa-vuong.webp"

const whole = { x: 0, y: 0, width: 1000, height: 1000 }
const cutouts = {
  sofa: {
    src: squareSofa,
    alt: "Sofa Nghệ 2 chỗ, vải, lưng rút nút",
    width: 640,
    height: 640,
    frame: { x: 60, y: 374, width: 880, height: 526 },
    scale: 70,
  },
  chair: {
    src: squareChair,
    alt: "Ghế xoay Hạt Dẻ, da, chân xoay",
    width: 640,
    height: 640,
    frame: { x: 188, y: 100, width: 623, height: 800 },
    scale: 66,
  },
  lamp: {
    src: hangingLamp,
    alt: "Đèn thả Phễu, kim loại đen, cổ gỗ",
    width: 640,
    height: 640,
    frame: { x: 213, y: 100, width: 574, height: 800 },
    scale: 54,
  },
  long: {
    src: longSofa,
    alt: "Sofa Đồng 3 chỗ, màu nâu hạt dẻ",
    width: 560,
    height: 217,
    frame: whole,
    scale: 86,
  },
  tall: {
    src: tallChair,
    alt: "Ghế ăn Gạch, màu đen",
    width: 440,
    height: 560,
    frame: whole,
    scale: 62,
  },
}
const inRoom = (
  <Photo
    src={roomChair}
    alt="Ghế bành Thu, da nâu cam, trong phòng khách"
    width={640}
    height={640}
    focusX={30}
    focusY={60}
  />
)

const prices = {
  one: (
    <Price>
      <PriceNow>13.900.000 ₫</PriceNow>
    </Price>
  ),
  from: (
    <Price>
      <PriceFrom>Từ</PriceFrom>
      <PriceNow>3.290.000 ₫</PriceNow>
    </Price>
  ),
  sale: (
    <Price>
      <PriceNow tone="sale">9.730.000 ₫</PriceNow>
      <PriceWas label="Giá cũ">13.900.000 ₫</PriceWas>
    </Price>
  ),
  saleFrom: (
    <Price>
      <PriceFrom>Từ</PriceFrom>
      <PriceNow tone="sale">121.200.000 ₫</PriceNow>
      <PriceWas label="Giá cũ">134.900.000 ₫</PriceWas>
    </Price>
  ),
  soldOut: (
    <Price>
      <PriceNow tone="muted">1.490.000 ₫</PriceNow>
    </Price>
  ),
}

const palette = [
  { name: "caramel", color: "#a9692c" },
  { name: "nâu hạt dẻ", color: "#5a3e33" },
  { name: "xám", color: "#b5aca3" },
  { name: "kem", color: "#f5efe2" },
]
const namesOf = (count: number) =>
  palette
    .slice(0, count)
    .map(({ name }) => name)
    .join(", ")

function Colours({ count, more = 0 }: { count: number; more?: number }) {
  return (
    <ColourDots
      label={`Có ${count + more} màu: ${namesOf(count)}${more ? ", rêu, đen, trắng" : ""}`}
    >
      {palette.slice(0, count).map(({ name, color }) => (
        <Swatch key={name} color={color} />
      ))}
      {more > 0 && <ColourDotsMore>+{more}</ColourDotsMore>}
    </ColourDots>
  )
}

type Sample = {
  name: string
  material: string
  media: ReactNode
  price: ReactNode
  marks?: ReactNode
  span?: "wide"
  look?: "faded"
  tone?: Tone
  align?: "top"
  isSaved?: boolean
  isLocked?: boolean
}

function Tile({
  name,
  material,
  media,
  price,
  marks,
  span,
  look,
  tone,
  align,
  isSaved,
  isLocked,
}: Sample) {
  return (
    <ProductTile span={span} look={look}>
      <ProductTileMedia tone={tone} align={align}>
        {media}
        {marks}
        <ProductTileQuickView
          aria-label={`Xem nhanh ${name}`}
          disabled={isLocked}
        />
      </ProductTileMedia>
      <ProductTileActions>
        <Toggle
          variant="like"
          aria-label={`Lưu món ${name}`}
          defaultPressed={isSaved}
          disabled={isLocked}
        >
          <IconHeart aria-hidden="true" />
        </Toggle>
      </ProductTileActions>
      <ProductTileTitle href="#mon">{name}</ProductTileTitle>
      <ProductTileMeta>{material}</ProductTileMeta>
      {price}
    </ProductTile>
  )
}

const products: Sample[] = [
  {
    name: "Sofa Nghệ 2 chỗ",
    material: "Vải, lưng rút nút",
    span: "wide",
    tone: "sky",
    media: <Cutout {...cutouts.sofa} />,
    marks: <Colours count={2} />,
    price: prices.one,
  },
  {
    name: "Ghế xoay Hạt Dẻ",
    material: "Da, chân xoay",
    media: <Cutout {...cutouts.chair} />,
    marks: (
      <>
        <Badge variant="sale">−30%</Badge>
        <Colours count={4} more={3} />
      </>
    ),
    price: prices.sale,
  },
  {
    name: "Đèn thả Phễu",
    material: "Kim loại đen, cổ gỗ",
    align: "top",
    look: "faded",
    media: <Cutout {...cutouts.lamp} />,
    marks: <Badge variant="inverse">Tạm hết</Badge>,
    price: prices.soldOut,
  },
  {
    name: "Ghế ăn Gạch",
    material: "Nhung, chân thép",
    media: <Cutout {...cutouts.tall} />,
    price: prices.from,
    isSaved: true,
  },
  {
    name: "Ghế bành Thu",
    material: "Da nâu cam, chân gỗ",
    span: "wide",
    tone: "blush",
    media: inRoom,
    price: prices.one,
  },
  {
    name: "Sofa góc Bến kéo dài, tay vịn bên phải, kèm hai gối tựa và một ghế đôn nhỏ rời",
    material: "Vải xám chống bẩn dệt hai lớp, chân gỗ sồi sơn mờ, đệm mút dày",
    media: <Cutout {...cutouts.long} />,
    marks: <Badge variant="sale">−10%</Badge>,
    price: prices.saleFrom,
  },
]
const others: Sample[] = [
  {
    name: "Ghế chờ trang sẵn sàng",
    material: "Nút xem nhanh còn khóa",
    media: <Cutout {...cutouts.chair} />,
    price: prices.sale,
    isLocked: true,
  },
  {
    name: "Ghế đã sẵn sàng",
    material: "Cùng ảnh, nút đã mở",
    media: <Cutout {...cutouts.chair} />,
    price: prices.sale,
  },
  {
    name: "Ghế ảnh phòng",
    material: "Ảnh không có khung",
    media: inRoom,
    price: prices.one,
  },
  {
    name: "Đèn mất ảnh",
    material: "Ảnh không tải được",
    media: <Cutout {...cutouts.lamp} src="/khong-co.webp" />,
    price: prices.one,
  },
]

const kinds = [
  ["Một giá", prices.one],
  ["Từ giá thấp nhất", prices.from],
  ["Đang giảm", prices.sale],
  ["Từ, đang giảm", prices.saleFrom],
  ["Tạm hết", prices.soldOut],
] as const

export function Products() {
  return (
    <Block id="mon" title="Món">
      <h3 className="text-title">Lưới món</h3>
      <ProductGrid data-testid="grid">
        {products.map((product) => (
          <Tile key={product.name} {...product} />
        ))}
      </ProductGrid>
      <h3 className="text-title">Trường hợp khó</h3>
      <ProductGrid data-testid="hard">
        {others.map((product) => (
          <Tile key={product.name} {...product} />
        ))}
      </ProductGrid>
      <h3 className="text-title">Giá</h3>
      <dl className="grid gap-4 md:grid-cols-2">
        {kinds.map(([name, price]) => (
          <div key={name} className="flex min-w-0 flex-col gap-1">
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd data-price={name}>{price}</dd>
          </div>
        ))}
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Ở khối hỏi mua</dt>
          <dd>
            <Price size="lg">
              <PriceFrom>Từ</PriceFrom>
              <PriceNow tone="sale">121.200.000 ₫</PriceNow>
              <PriceWas label="Giá cũ">134.900.000 ₫</PriceWas>
            </Price>
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Ở hàng món</dt>
          <dd>
            <Price size="sm">
              <PriceNow>2.690.000 ₫</PriceNow>
            </Price>
          </dd>
        </div>
      </dl>
    </Block>
  )
}
