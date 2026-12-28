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
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { Toaster, toast } from "@workspace/ui/components/toast"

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
      <DialogTrigger render={<Button variant="outline" data-opens="dialog" />}>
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
            <DialogClose render={<Button variant="outline" />}>Hủy</DialogClose>
            <Button type="submit">Lưu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LayerConfirm() {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="outline" data-opens="alertdialog" />}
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

function LayerSheet() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" data-opens="dialog" />}>
        Mở bảng trượt
      </SheetTrigger>
      <SheetContent closeLabel="Đóng">
        <SheetHeader>
          <SheetTitle>Lọc món</SheetTitle>
          <SheetDescription>Chọn xong thì danh sách đổi.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

function LayerMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" data-opens="menu" />}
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

function LayerToast() {
  return (
    <Toaster label="Thông báo" closeLabel="Đóng thông báo">
      <Button
        variant="outline"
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

export function Overlays() {
  return (
    <Block id="lop-noi" title="Lớp nổi">
      <div className="flex flex-wrap gap-4">
        <LayerDialog name="Mở hộp ngắn" />
        <LayerDialog name="Mở hộp dài" isLong />
        <LayerConfirm />
        <LayerSheet />
        <LayerMenu />
        <LayerToast />
      </div>
    </Block>
  )
}
