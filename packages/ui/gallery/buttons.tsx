import {
  IconArrowLeft,
  IconHeart,
  IconMenu2,
  IconShoppingBag,
  IconTrash,
} from "@tabler/icons-react"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { CountBadge } from "@workspace/ui/components/count-badge"
import { Input } from "@workspace/ui/components/input"
import { Spinner } from "@workspace/ui/components/spinner"
import { Swatch } from "@workspace/ui/components/swatch"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useState } from "react"
import type { ComponentProps, ReactNode } from "react"

import { Block } from "./block"

const variants = [
  ["default", "Mua ngay"],
  ["inverse", "Hỏi qua Zalo"],
  ["secondary", "Dưới 15 triệu"],
  ["ghost", "Trang chủ"],
  ["link", "Bỏ hết bộ lọc"],
  ["destructive", "Xóa món"],
] as const
const sizes = ["sm", "default", "lg"] as const
const long = "Đặt 12 món đang có trong giỏ và hẹn ngày giao"

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{name}</h3>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </div>
  )
}

const colors = [
  { color: "#c2703d", name: "Cam", "aria-current": "true" },
  { color: "#f5efe2", name: "Kem" },
  { color: "#ffffff", name: "Trắng" },
  { color: "#2f4a3a", name: "Rêu" },
  {
    color: "#33527a",
    name: "Xanh dương, không có món",
    href: undefined,
    render: <LockedLink />,
  },
  {
    color: "#eadfc8",
    name: "Be, không có món",
    href: undefined,
    render: <LockedLink />,
  },
] as const
const materials = [
  { color: "#6b4a34", name: "Da nâu", defaultChecked: true },
  { color: "#f5efe2", name: "Vải kem" },
  { color: "#2f4a3a", name: "Vải rêu", disabled: true },
]

function Rooms() {
  const [room, setRoom] = useState("Phòng khách")
  return (
    <ButtonGroup variant="spaced" aria-label="Phòng">
      {["Phòng khách", "Phòng ngủ"].map((name) => (
        <Button
          key={name}
          variant="secondary"
          aria-pressed={name === room}
          onClick={() => {
            setRoom(name)
          }}
        >
          {name}
        </Button>
      ))}
    </ButtonGroup>
  )
}

function LockedLink(props: ComponentProps<"a">) {
  return (
    <a {...props} role="link" aria-disabled="true">
      {props.children}
    </a>
  )
}

function Sending() {
  const [sending, setSending] = useState(false)
  const start = () => {
    setSending(true)
  }
  return (
    <>
      <Button
        data-testid="send"
        disabled={sending}
        focusableWhenDisabled
        onClick={start}
      >
        {sending && <Spinner variant="shapes" />}
        Gửi câu hỏi
      </Button>
      <Button
        data-testid="send-icon"
        variant="inverse"
        size="lg"
        disabled={sending}
        focusableWhenDisabled
        onClick={start}
      >
        {sending && <Spinner variant="shapes" />}
        <IconShoppingBag aria-hidden="true" data-icon="inline-start" />
        Giữ món này
      </Button>
      <Button
        data-testid="send-sm"
        variant="secondary"
        size="sm"
        disabled={sending}
        focusableWhenDisabled
        onClick={start}
      >
        {sending && <Spinner variant="shapes" />}
        Lưu
      </Button>
      <Button
        variant="ghost"
        disabled={!sending}
        onClick={() => {
          setSending(false)
        }}
      >
        Dừng
      </Button>
    </>
  )
}

function Controls({ badges = false }: { badges?: boolean }) {
  return (
    <>
      {sizes.map((size) => (
        <Row key={size} name={`Cỡ ${size}`}>
          {variants.map(([variant, label]) => (
            <Button
              key={variant}
              variant={variant}
              size={size}
              data-size={size}
            >
              {label}
            </Button>
          ))}
          <Button variant="secondary" size={size}>
            <IconArrowLeft aria-hidden="true" data-icon="inline-start" />
            Quay lại
          </Button>
        </Row>
      ))}
      <Row name="Nút icon">
        <Button
          variant="ghost"
          size="icon"
          data-size="default"
          aria-label="Menu"
        >
          <IconMenu2 aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Đã lưu, 3 món">
          <IconHeart aria-hidden="true" />
          {badges && <CountBadge variant="like">3</CountBadge>}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Giỏ, 12 món">
          <IconShoppingBag aria-hidden="true" />
          {badges && <CountBadge>12</CountBadge>}
        </Button>
        <Button
          variant="destructive"
          size="icon-sm"
          data-size="sm"
          aria-label="Xóa"
        >
          <IconTrash aria-hidden="true" />
        </Button>
        <Input
          className="w-48"
          aria-label="Ô nhập đứng cạnh nút"
          placeholder="Ô nhập"
          data-size="default"
        />
      </Row>
    </>
  )
}

export function Buttons() {
  return (
    <Block id="nut" title="Nút">
      <div data-density="comfortable" className="flex flex-col gap-8">
        <Controls badges />
      </div>
      <h3 className="text-title">Trong dashboard</h3>
      <div data-density="compact" className="flex flex-col gap-8">
        <Controls />
      </div>
      <Row name="Đang gửi">
        <Sending />
      </Row>
      <Row name="Bị khóa">
        {variants.map(([variant, label]) => (
          <Button key={variant} variant={variant} disabled>
            {label}
          </Button>
        ))}
        <ButtonLink variant="ghost" render={<LockedLink />}>
          Trang trước
        </ButtonLink>
        <Toggle variant="chip" disabled>
          Hết hàng
        </Toggle>
        <Toggle variant="chip" disabled defaultPressed>
          Đang bày
        </Toggle>
      </Row>
      <Row name="Đang chọn và bị khóa">
        {variants.map(([variant]) => (
          <Button key={variant} variant={variant} aria-pressed disabled>
            {`Kiểu ${variant}`}
          </Button>
        ))}
        {(["secondary", "ghost"] as const).map((variant) => (
          <ButtonLink
            key={variant}
            variant={variant}
            aria-current="true"
            render={<LockedLink />}
          >
            {`Liên kết ${variant}`}
          </ButtonLink>
        ))}
        <Toggle disabled defaultPressed>
          Bật tắt
        </Toggle>
        <Toggle variant="like" aria-label="Lưu đèn" disabled defaultPressed>
          <IconHeart aria-hidden="true" />
        </Toggle>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Đỏ"
          aria-pressed
          disabled
        >
          <Swatch color={colors[0].color} />
        </Button>
      </Row>
      <Row name="Chip">
        <ToggleGroup multiple defaultValue={["cam"]} aria-label="Màu">
          {["Vàng, cam", "Xanh lá", "Trắng, kem"].map((name, index) => (
            <ToggleGroupItem
              key={name}
              variant="chip"
              value={index ? name : "cam"}
            >
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      <Row name="Liên kết lọc và chọn tại chỗ">
        <ButtonGroup variant="spaced" aria-label="Loại hàng">
          <ButtonLink variant="secondary" size="sm" href="#nut">
            Bàn
          </ButtonLink>
          <ButtonLink
            variant="secondary"
            size="sm"
            href="#nut"
            aria-current="true"
          >
            Ghế
          </ButtonLink>
          <ButtonLink
            variant="secondary"
            size="sm"
            href="#nut"
            aria-current="page"
          >
            Sofa
          </ButtonLink>
          <ButtonLink variant="secondary" size="sm" render={<LockedLink />}>
            Đèn, không có món
          </ButtonLink>
        </ButtonGroup>
        <Rooms />
      </Row>
      <Row name="Chấm màu">
        <ButtonGroup variant="spaced" aria-label="Lọc theo màu">
          {colors.map(({ color, name, ...state }) => (
            <ButtonLink
              key={name}
              variant="ghost"
              size="icon-sm"
              href="#nut"
              {...state}
            >
              <Swatch color={color} />
              <VisuallyHidden>{name}</VisuallyHidden>
            </ButtonLink>
          ))}
        </ButtonGroup>
        <fieldset className="flex flex-wrap gap-4">
          <legend className="sr-only">Chất liệu</legend>
          {materials.map(({ color, name, ...state }) => (
            <label key={name} className="flex items-center gap-2">
              <input type="radio" name="chat-lieu" {...state} />
              <Swatch color={color} />
              {name}
            </label>
          ))}
        </fieldset>
        <span className="flex gap-1">
          {colors.map(({ color, name }) => (
            <Swatch key={name} color={color} className="size-3" />
          ))}
        </span>
      </Row>
      <Row name="Lưu món">
        <div className="flex gap-4 rounded-tile bg-muted p-4">
          <Toggle variant="like" aria-label="Lưu ghế">
            <IconHeart aria-hidden="true" />
          </Toggle>
          <Toggle variant="like" aria-label="Lưu bàn" defaultPressed>
            <IconHeart aria-hidden="true" />
          </Toggle>
        </div>
      </Row>
      <Row name="Trên nền xám">
        <div data-testid="grey" className="rounded-tile bg-muted p-4">
          <Button variant="ghost">Trang sau</Button>
        </div>
      </Row>
      <Row name="Trên nền mực">
        <div
          data-testid="ink"
          className="flex flex-wrap gap-4 rounded-tile surface-inverse p-4"
        >
          <Button>Hỏi qua Zalo</Button>
          <Button variant="secondary">Xem giỏ</Button>
          <Button variant="link">Hoàn tác</Button>
        </div>
      </Row>
      <Row name="Hàng nút">
        <ButtonGroup variant="spaced" aria-label="Việc với món này">
          <Button>Mua ngay</Button>
          <Button variant="secondary">Xem chi tiết</Button>
        </ButtonGroup>
      </Row>
      <Row name="Đáy hộp thoại">
        <ButtonGroup variant="footer" aria-label="Đáy hộp" className="w-96">
          <ButtonLink variant="secondary" href="#nut">
            Chi tiết
          </ButtonLink>
          <Button>Hỏi qua Zalo</Button>
        </ButtonGroup>
      </Row>
      <Row name="Chữ dài trong ô hẹp">
        <div className="w-64">
          <Button data-testid="long" variant="secondary">
            {long}
          </Button>
        </div>
        <Button data-testid="long-icon" variant="inverse" size="lg">
          <IconShoppingBag aria-hidden="true" data-icon="inline-start" />
          {long}
        </Button>
      </Row>
      <Row name="Dấu chờ">
        <Spinner variant="shapes" label="Đang tải" className="size-12" />
        <Spinner label="Đang tải danh sách" />
      </Row>
    </Block>
  )
}
