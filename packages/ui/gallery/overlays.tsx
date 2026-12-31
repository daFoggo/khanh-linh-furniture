import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@workspace/ui/components/combobox"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  ResponsiveDrawer,
} from "@workspace/ui/components/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuUser,
} from "@workspace/ui/components/dropdown-menu"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Toaster, toast } from "@workspace/ui/components/toast"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useState } from "react"

import { Block } from "./block"

const lines = Array.from(
  { length: 30 },
  (_, index) => `Dòng ${index + 1} của một câu trả lời rất dài.`
)

function LayerDialog({
  name,
  isLong = false,
}: {
  name: string
  isLong?: boolean
}) {
  const id = isLong ? "mon-dai" : "mon-ngan"
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="secondary" data-opens="dialog-content" />}
      >
        {name}
      </DialogTrigger>
      <DialogContent closeLabel={isLong ? "Đóng" : undefined}>
        <DialogHeader>
          <DialogTitle>
            {isLong
              ? "Lịch sử của “Cầu thang hẹp, không có thang máy thì sao?”"
              : "Sửa món"}
          </DialogTitle>
          {!isLong && (
            <DialogDescription>Khách thấy chữ này trên web.</DialogDescription>
          )}
        </DialogHeader>
        <form>
          <DialogBody>
            <Field>
              <FieldLabel htmlFor={id}>Tên món</FieldLabel>
              <Input id={id} defaultValue="Ghế bành Đêm" />
            </Field>
            {isLong && lines.map((line) => <p key={line}>{line}</p>)}
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Hủy
            </DialogClose>
            <Button type="submit">Lưu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LayerDrawer({
  name,
  isLong = false,
}: {
  name: string
  isLong?: boolean
}) {
  const id = isLong ? "ngan-dai" : "ngan-ngan"
  const [text, setText] = useState("Ghế bành Đêm")
  return (
    <ResponsiveDrawer
      onOpenChange={(isOpen, { cancel }) => {
        if (!isOpen && text !== "Ghế bành Đêm") cancel()
      }}
    >
      <DrawerTrigger
        render={<Button variant="secondary" data-opens="drawer-popup" />}
      >
        {name}
      </DrawerTrigger>
      <DrawerContent size={isLong ? "lg" : "default"}>
        <DrawerHeader>
          <DrawerTitle>
            {isLong
              ? "Lịch sử của “Cầu thang hẹp, không có thang máy thì sao?”"
              : "Sửa tên món"}
          </DrawerTitle>
          {!isLong && (
            <DrawerDescription>
              Đổi chữ rồi thì ngăn không đóng.
            </DrawerDescription>
          )}
        </DrawerHeader>
        <form>
          <DrawerBody>
            <Field>
              <FieldLabel htmlFor={id}>Tên món</FieldLabel>
              <Input
                id={id}
                value={text}
                onChange={({ target }) => {
                  setText(target.value)
                }}
              />
            </Field>
            {isLong && lines.map((line) => <p key={line}>{line}</p>)}
          </DrawerBody>
          <DrawerFooter>
            <DrawerClose render={<Button variant="secondary" />}>
              Hủy
            </DrawerClose>
            <Button type="submit">Lưu</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </ResponsiveDrawer>
  )
}

function LayerSide() {
  return (
    <Drawer swipeDirection="left">
      <DrawerTrigger
        render={<Button variant="secondary" data-opens="drawer-popup" />}
      >
        Mở ngăn bên trái
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Lọc món</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <Button variant="secondary">Phòng khách</Button>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}

function LayerConfirm() {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant="secondary" data-opens="alert-dialog-content" />
        }
      >
        Mở hộp xác nhận
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Bỏ phần đang gõ?</AlertDialogTitle>
          <AlertDialogDescription>
            Những gì bạn vừa gõ chưa được lưu và sẽ mất.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Gõ tiếp</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Bỏ</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function LayerMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="secondary" data-opens="dropdown-menu-content" />
        }
      >
        Mở trình đơn
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuUser name="Lan" detail="lan@example.test" />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>Sửa</DropdownMenuItem>
          <DropdownMenuItem disabled>Lên</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Xóa</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const rooms = ["Phòng khách", "Phòng ngủ", "Phòng ăn"]

function LayerSelect() {
  return (
    <Select defaultValue="Phòng khách">
      <SelectTrigger
        aria-label="Mở danh sách chọn"
        data-opens="select-content"
        className="w-52"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {rooms.map((room, index) => (
            <SelectItem key={room} value={room} disabled={index === 2}>
              {room}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function LayerCombobox() {
  return (
    <Combobox items={rooms} defaultValue="Phòng khách">
      <ComboboxTrigger
        aria-label="Mở danh sách tìm"
        data-opens="combobox-content"
        render={<Button variant="secondary" />}
      >
        <ComboboxValue />
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput
          placeholder="Tìm phòng"
          aria-label="Tìm phòng"
          showTrigger={false}
        />
        <ComboboxEmpty>Không có phòng này.</ComboboxEmpty>
        <ComboboxList>
          {(room: string) => (
            <ComboboxItem key={room} value={room}>
              {room}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function LayerTooltip() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Tooltip open={isOpen}>
      <TooltipTrigger
        render={
          <Button
            variant="secondary"
            data-opens="tooltip-content"
            onClick={() => {
              setIsOpen(!isOpen)
            }}
          />
        }
      >
        Mở chú thích
      </TooltipTrigger>
      <TooltipContent>Tổng quan</TooltipContent>
    </Tooltip>
  )
}

function LayerToast() {
  return (
    <Toaster label="Thông báo" closeLabel="Đóng thông báo">
      <Button
        variant="secondary"
        data-opens="toast"
        onClick={() => {
          toast.add({ type: "success", title: "Đã lưu thay đổi", timeout: 0 })
        }}
      >
        Mở thông báo
      </Button>
    </Toaster>
  )
}

function LayerCommand() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Dialog>
        <DialogTrigger
          render={<Button variant="secondary" data-opens="dialog-content" />}
        >
          Mở tìm nhanh
        </DialogTrigger>
        <DialogContent placement="top" closeLabel="Đóng">
          <DialogHeader className="sr-only">
            <DialogTitle>Tìm nhanh</DialogTitle>
            <DialogDescription>Gõ tên món để tìm.</DialogDescription>
          </DialogHeader>
          <Command variant="plain">
            <CommandInput placeholder="Tìm nhanh…" />
            <CommandList>
              <CommandEmpty>Không tìm thấy</CommandEmpty>
              <CommandGroup heading="Gợi ý">
                <CommandItem value="sofa">Sofa</CommandItem>
                <CommandItem value="ban">Bàn ăn</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    </div>
  )
}

export function Overlays() {
  return (
    <Block id="lop-noi" title="Lớp nổi">
      <div className="flex flex-wrap gap-4">
        <LayerDialog name="Mở hộp ngắn" />
        <LayerDialog name="Mở hộp dài" isLong />
        <LayerDrawer name="Mở ngăn kéo" />
        <LayerDrawer name="Mở ngăn kéo dài" isLong />
        <LayerSide />
        <LayerConfirm />
        <LayerMenu />
        <LayerSelect />
        <LayerCombobox />
        <LayerTooltip />
        <LayerToast />
      </div>
      <LayerCommand />
    </Block>
  )
}
