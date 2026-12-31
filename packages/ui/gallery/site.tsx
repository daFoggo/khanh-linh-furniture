import { IconHeart, IconSearch } from "@tabler/icons-react"
import { Badge } from "@workspace/ui/components/badge"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { ButtonLink } from "@workspace/ui/components/button"
import { Cutout } from "@workspace/ui/components/cutout"
import {
  Disclosure,
  DisclosureContent,
  DisclosureTitle,
} from "@workspace/ui/components/disclosure"
import {
  NavPanel,
  NavPanelContent,
  NavPanelTrigger,
} from "@workspace/ui/components/nav-panel"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@workspace/ui/components/navigation-menu"
import { SkipLink } from "@workspace/ui/components/page"
import { Photo } from "@workspace/ui/components/photo"
import {
  Section,
  SectionActions,
  SectionChoice,
  SectionChoices,
  SectionHeader,
  SectionTitle,
} from "@workspace/ui/components/section"
import type { ShapeName } from "@workspace/ui/components/shape"
import {
  ShapeNav,
  ShapeNavFigure,
  ShapeNavLabel,
  ShapeNavLink,
} from "@workspace/ui/components/shape-nav"
import {
  SiteFooter,
  SiteFooterEnd,
  SiteFooterGroup,
  SiteFooterNumber,
} from "@workspace/ui/components/site-footer"
import {
  SiteBrand,
  SiteBrandName,
  SiteHeader,
  SiteHeaderActions,
  SiteNav,
  SiteNavLink,
  SiteSearchLink,
} from "@workspace/ui/components/site-header"
import type { Tone } from "@workspace/ui/lib/tone"
import type { ComponentProps, ReactNode } from "react"

import { Block } from "./block"
import roundTable from "./img/ban-tron.webp"
import hangingLamp from "./img/den-treo.webp"
import tallChair from "./img/ghe-doc.webp"
import roomChair from "./img/ghe-trong-phong.webp"
import squareChair from "./img/ghe-vuong.webp"
import woodBed from "./img/giuong-go.webp"
import squareSofa from "./img/sofa-vuong.webp"
import longDresser from "./img/tu-dai.webp"

const square = { alt: "", width: 640, height: 640 }
const whole = { x: 0, y: 0, width: 1000, height: 1000 }
const photos = {
  sofa: (
    <Cutout
      {...square}
      src={squareSofa}
      frame={{ x: 60, y: 374, width: 880, height: 526 }}
      scale={74}
    />
  ),
  chair: (
    <Cutout
      {...square}
      src={squareChair}
      frame={{ x: 188, y: 100, width: 623, height: 800 }}
    />
  ),
  lamp: (
    <Cutout
      {...square}
      src={hangingLamp}
      frame={{ x: 213, y: 100, width: 574, height: 800 }}
    />
  ),
  table: (
    <Cutout
      {...square}
      src={roundTable}
      frame={{ x: 60, y: 284, width: 880, height: 616 }}
      scale={70}
    />
  ),
  bed: (
    <Cutout
      {...square}
      src={woodBed}
      frame={{ x: 60, y: 347, width: 880, height: 553 }}
      scale={76}
    />
  ),
  dresser: (
    <Cutout
      {...square}
      src={longDresser}
      frame={{ x: 60, y: 328, width: 880, height: 572 }}
      scale={72}
    />
  ),
  tall: (
    <Cutout src={tallChair} alt="" width={440} height={560} frame={whole} />
  ),
}
const room = (focusX: number) => (
  <Photo {...square} src={roomChair} focusX={focusX} focusY={60} />
)

type Kind = {
  name: string
  shape: ShapeName
  active: ShapeName
  figure: ReactNode
  tone?: Tone
  variant?: "clip"
}

const everything: Kind = {
  name: "Tất cả",
  shape: "circle",
  active: "cookie12",
  figure: "44",
}
const kinds: Kind[] = [
  {
    name: "Bán chạy",
    shape: "sunny",
    active: "cookie9",
    tone: "butter",
    figure: photos.tall,
  },
  {
    name: "Sofa",
    shape: "cookie4",
    active: "cookie6",
    tone: "sky",
    figure: photos.sofa,
  },
  {
    name: "Ghế",
    shape: "clover",
    active: "flower",
    tone: "blush",
    figure: photos.chair,
  },
  {
    name: "Bàn",
    shape: "circle",
    active: "cookie12",
    tone: "leaf",
    figure: photos.table,
  },
  {
    name: "Giường",
    shape: "pentagon",
    active: "gem",
    tone: "sky",
    figure: photos.bed,
  },
  {
    name: "Tủ",
    shape: "gem",
    active: "pentagon",
    tone: "blush",
    figure: photos.dresser,
  },
  {
    name: "Đèn",
    shape: "flower",
    active: "clover",
    tone: "leaf",
    figure: photos.lamp,
  },
]
const longKinds: Kind[] = [
  everything,
  {
    name: "Bàn ăn mở rộng cho căn hộ nhỏ",
    shape: "circle",
    active: "cookie12",
    tone: "leaf",
    figure: photos.table,
  },
  {
    name: "Nghiêngnghiêngnghiêng",
    shape: "gem",
    active: "pentagon",
    tone: "blush",
    figure: photos.dresser,
  },
  {
    name: "Kệ",
    shape: "clover",
    active: "flower",
    figure: photos.chair,
  },
]
const rooms: Kind[] = [
  {
    name: "Phòng khách",
    shape: "cookie4",
    active: "cookie6",
    variant: "clip",
    figure: room(30),
  },
  {
    name: "Phòng ngủ",
    shape: "clover",
    active: "flower",
    variant: "clip",
    figure: room(70),
  },
]

function Kinds({
  label,
  items,
  chosen,
  size,
}: {
  label: string
  items: Kind[]
  chosen?: string
  size?: ComponentProps<typeof ShapeNav>["size"]
}) {
  return (
    <ShapeNav aria-label={label} size={size}>
      {items.map(({ name, tone, figure, ...shapes }) => (
        <ShapeNavLink
          key={name}
          href="#khung-trang"
          tone={tone}
          aria-current={name === chosen ? "page" : undefined}
        >
          <ShapeNavFigure {...shapes}>{figure}</ShapeNavFigure>
          <ShapeNavLabel>{name}</ShapeNavLabel>
        </ShapeNavLink>
      ))}
    </ShapeNav>
  )
}

function Header({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <SiteHeader>
      <SiteBrand href="#khung-trang">
        <SiteBrandName>{name}</SiteBrandName>
      </SiteBrand>
      {children}
      <SiteHeaderActions>
        <SiteSearchLink href="#khung-trang">
          <IconSearch aria-hidden="true" />
          <span>Tìm kiếm</span>
        </SiteSearchLink>
        <ButtonLink
          variant="ghost"
          size="icon-sm"
          href="#khung-trang"
          aria-label="Đã lưu"
          className="max-xs:hidden"
        >
          <IconHeart aria-hidden="true" />
        </ButtonLink>
      </SiteHeaderActions>
    </SiteHeader>
  )
}

const questions = [
  [
    "Giá giường đã gồm nệm chưa?",
    "Giá giường chưa gồm nệm. Cỡ nệm hợp với khung ghi ở kích thước của món.",
  ],
  [
    "Cầu thang hẹp, không có thang máy thì sao?",
    "Thợ đo lối vào trước khi chở. Món nào tháo được thì tháo ra rồi lắp lại trong phòng, không tính thêm tiền.",
  ],
  [
    "Ở ngoài Hà Nội và TP.HCM có giao không, và phí giao tính thế nào khi nhà ở huyện đảo hoặc xã miền núi?",
    "Có. Shop báo phí trước khi giao.",
  ],
] as const

export function Site() {
  return (
    <Block id="khung-trang" title="Khung trang">
      <h3 className="text-title">Đầu trang</h3>
      <div data-testid="khung" className="-mx-pad bg-background">
        <SkipLink
          href="#danh-sach-mon"
          data-testid="bo-qua"
          onClick={({ currentTarget }) => {
            currentTarget.dataset.pressed = ""
          }}
        >
          Tới danh sách món
        </SkipLink>
        <Alert variant="notice" role="note">
          <AlertDescription>
            Giao và lắp miễn phí nội thành. <a href="#hoi-dap">Xem cách giao</a>
          </AlertDescription>
        </Alert>
        <Header name="Khánh Linh">
          <SiteNav aria-label="Trang chính">
            <NavPanel>
              <NavPanelTrigger>Sản phẩm</NavPanelTrigger>
              <NavPanelContent>
                <Kinds
                  label="Loại món trong bảng"
                  items={[...kinds, everything]}
                  size="lg"
                />
              </NavPanelContent>
            </NavPanel>
            <SiteNavLink href="#khung-trang" className="max-xl:hidden">
              Theo phòng
            </SiteNavLink>
            <SiteNavLink
              href="#khung-trang"
              emphasis="accent"
              className="max-xl:hidden"
            >
              Đang giảm
            </SiteNavLink>
            <SiteNavLink
              href="#khung-trang"
              aria-current="page"
              className="max-xl:hidden"
            >
              Hỗ trợ
            </SiteNavLink>
          </SiteNav>
        </Header>
        <div className="flex flex-col gap-sec px-pad py-top">
          <Kinds
            label="Loại món"
            items={[everything, ...kinds]}
            chosen="Sofa"
          />
          <Section id="danh-sach-mon" tabIndex={-1}>
            <SectionHeader>
              <SectionTitle>Bán chạy tuần này</SectionTitle>
              <SectionActions>
                <ButtonLink variant="secondary" href="#khung-trang">
                  Xem tất cả sản phẩm
                </ButtonLink>
              </SectionActions>
            </SectionHeader>
            <p className="text-muted-foreground">Lưới món nằm ở đây.</p>
          </Section>
          <Section surface="tone" tone="butter">
            <SectionHeader>
              <SectionTitle>Đang giảm tới hết tháng</SectionTitle>
              <Badge variant="burst" render={<div />}>
                <div>đến</div>
                −30%
              </Badge>
            </SectionHeader>
            <p>Khối có tông, cho đợt giảm giá.</p>
          </Section>
          <Kinds
            label="Loại món, cỡ lớn nhất"
            items={[...kinds, everything]}
            size="xl"
          />
          <Section>
            <SectionTitle>Mua theo phòng</SectionTitle>
            <SectionChoices aria-label="Chọn phòng">
              {["Phòng khách", "Phòng ăn", "Phòng ngủ"].map((name, index) => (
                <SectionChoice
                  key={name}
                  href="#khung-trang"
                  aria-current={index === 0 ? "true" : undefined}
                >
                  {name}
                </SectionChoice>
              ))}
            </SectionChoices>
          </Section>
          <Section id="hoi-dap">
            <SectionTitle size="title">Hỏi đáp</SectionTitle>
            <div>
              {questions.map(([question, answer]) => (
                <Disclosure key={question}>
                  <DisclosureTitle>{question}</DisclosureTitle>
                  <DisclosureContent>
                    <p>{answer}</p>
                  </DisclosureContent>
                </Disclosure>
              ))}
            </div>
          </Section>
        </div>
        <SiteFooter>
          <SiteFooterGroup label="Hỏi và đặt qua Zalo">
            <SiteFooterNumber href="#khung-trang">
              0900 000 000
            </SiteFooterNumber>
            <span>9:00 đến 20:30, cả cuối tuần</span>
          </SiteFooterGroup>
          <SiteFooterGroup label="Sản phẩm">
            {kinds.slice(1).map(({ name }) => (
              <a key={name} href="#khung-trang">
                {name}
              </a>
            ))}
          </SiteFooterGroup>
          <SiteFooterGroup label="Hỗ trợ">
            <a href="#khung-trang">Giao hàng, lắp đặt</a>
            <a href="#khung-trang">Bảo hành</a>
            <a href="#khung-trang">Đổi trả</a>
          </SiteFooterGroup>
          <SiteFooterGroup label="Showroom">
            <a href="#khung-trang">
              Tầng 1 và tầng 2, tòa nhà Hoa Sữa, số 128 ngõ 45 đường Nguyễn
              Hoàng Tôn, phường Xuân La, quận Tây Hồ, Hà Nội
            </a>
          </SiteFooterGroup>
          <SiteFooterEnd>
            <SiteBrand href="#khung-trang">
              <SiteBrandName>Khánh Linh</SiteBrandName>
            </SiteBrand>
            <span>Bản thử. Địa chỉ và số điện thoại là dữ liệu mẫu.</span>
          </SiteFooterEnd>
        </SiteFooter>
      </div>
      <h3 className="text-title">Trường hợp khó</h3>
      <div className="-mx-pad">
        <Header name="Nội thất gỗ tự nhiên Khánh Linh Hà Nội" />
      </div>
      <Kinds
        label="Đang ở loại cuối"
        items={[everything, ...kinds]}
        chosen="Đèn"
      />
      <Kinds label="Tên dài" items={longKinds} chosen="Tất cả" />
      <Kinds label="Một loại" items={kinds.slice(1, 2)} />
      <Kinds label="Không có loại nào" items={[]} />
      <Kinds label="Phòng" items={rooms} chosen="Phòng ngủ" size="lg" />
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger>Sản phẩm</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#khung-trang">Sofa</NavigationMenuLink>
              <NavigationMenuLink href="#khung-trang">Bàn</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </Block>
  )
}
