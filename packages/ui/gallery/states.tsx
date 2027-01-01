import { IconPencil, IconPlus, IconQuestionMark } from "@tabler/icons-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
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
} from "@workspace/ui/components/drawer"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { PageCode, PageTitle } from "@workspace/ui/components/page"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import { Progress } from "@workspace/ui/components/progress"
import { Spinner } from "@workspace/ui/components/spinner"
import { StatePage } from "@workspace/ui/components/state"
import { Status } from "@workspace/ui/components/status"
import { Switch } from "@workspace/ui/components/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowButton,
} from "@workspace/ui/components/table"
import { TextTable } from "@workspace/ui/components/text-table"
import { Toggle } from "@workspace/ui/components/toggle"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import type { ReactNode } from "react"

import { Block } from "./block"

function Kind({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-start gap-4">
        {children}
      </CardContent>
    </Card>
  )
}

function FieldStates() {
  return (
    <Kind title="Ô nhập">
      <FieldGroup className="max-w-sm">
        <Field>
          <FieldLabel htmlFor="tt-nghi">Tên</FieldLabel>
          <Input id="tt-nghi" placeholder="Ví dụ: Lan" />
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="tt-sai">Tên, bị sai</FieldLabel>
          <Input id="tt-sai" placeholder="Ví dụ: Lan" aria-invalid />
          <FieldError>Chưa có tên.</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="tt-khoa">Tên, bị khóa</FieldLabel>
          <Input id="tt-khoa" placeholder="Ví dụ: Lan" disabled />
        </Field>
      </FieldGroup>
    </Kind>
  )
}

function ButtonStates() {
  return (
    <>
      <Kind title="Nút">
        <Button data-testid="tt-nut">Lưu</Button>
        <Button data-testid="tt-nut-ban" disabled focusableWhenDisabled>
          <Spinner />
          Lưu
        </Button>
        <Button data-testid="tt-nut-khoa" disabled>
          Lưu
        </Button>
        <Button variant="secondary">Hủy</Button>
        <Button>
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          Thêm câu hỏi
        </Button>
        <Button
          data-testid="tt-icon"
          variant="ghost"
          size="icon-sm"
          aria-label="Sửa"
        >
          <IconPencil aria-hidden="true" />
        </Button>
        <Button
          data-testid="tt-icon-mo"
          variant="ghost"
          size="icon-sm"
          aria-label="Sửa, đang mở"
          aria-expanded
        >
          <IconPencil aria-hidden="true" />
        </Button>
      </Kind>
      <Kind title="Bật tắt">
        <Toggle data-testid="tt-bat">Đậm</Toggle>
        <Toggle data-testid="tt-bat-chon" defaultPressed>
          Đậm
        </Toggle>
      </Kind>
      <Kind title="Chip">
        <ToggleGroup multiple defaultValue={["chon"]} aria-label="Loại">
          <ToggleGroupItem data-testid="tt-chip" variant="chip" value="nghi">
            Ghế
          </ToggleGroupItem>
          <ToggleGroupItem
            data-testid="tt-chip-chon"
            variant="chip"
            value="chon"
          >
            Ghế
          </ToggleGroupItem>
          <ToggleGroupItem
            data-testid="tt-chip-khoa"
            variant="chip"
            value="khoa"
            disabled
          >
            Ghế
          </ToggleGroupItem>
        </ToggleGroup>
      </Kind>
    </>
  )
}

function ListParts() {
  return (
    <Kind title="Sắp xếp và ngăn kéo lọc">
      <NativeSelect aria-label="Sắp xếp" data-testid="tt-sap-xep">
        <NativeSelectOption>Nổi bật</NativeSelectOption>
        <NativeSelectOption>Giá thấp đến cao</NativeSelectOption>
      </NativeSelect>
      <Drawer showSwipeHandle>
        <DrawerTrigger render={<Button variant="secondary" size="sm" />}>
          Lọc
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Lọc món</DrawerTitle>
            <DrawerDescription>Chọn xong thì danh sách đổi.</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <Button variant="secondary">Dưới 3 triệu</Button>
          </DrawerBody>
          <DrawerFooter>
            <Button variant="secondary">Xóa lọc</Button>
            <DrawerClose render={<Button variant="inverse" />}>
              Xem 8 món
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </Kind>
  )
}

const actions = ["Sửa", "Ẩn khỏi trang"]

function RowMenu({ name }: { name: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Việc với ${name}`}
          />
        }
      >
        <IconPencil aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          {actions.map((action) => (
            <DropdownMenuItem key={action}>{action}</DropdownMenuItem>
          ))}
          <DropdownMenuItem disabled>Đưa lên</DropdownMenuItem>
          <DropdownMenuCheckboxItem defaultChecked>
            Mới nhất trước
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RowStates() {
  return (
    <Kind title="Hàng và mục menu">
      <div className="w-full">
        <Table aria-label="Câu hỏi" data-testid="tt-bang">
          <TableHeader>
            <TableRow>
              <TableHead>Câu hỏi</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {["Giá đã gồm nệm chưa?", "Hủy đơn có mất cọc không?"].map(
              (name, index) => (
                <TableRow key={name}>
                  <TableHead scope="row" wrap>
                    <TableRowButton>{name}</TableRowButton>
                  </TableHead>
                  <TableCell>
                    <Status variant={index ? "off" : "on"}>
                      {index ? "Đang ẩn" : "Đang hiện"}
                    </Status>
                  </TableCell>
                  <TableCell>
                    <RowMenu name={name} />
                  </TableCell>
                </TableRow>
              )
            )}
          </TableBody>
        </Table>
      </div>
    </Kind>
  )
}

const ArticleTable = () => (
  <Kind title="Bảng trong bài viết">
    <div className="w-full min-w-0">
      <TextTable
        label="Kích thước bàn"
        head={["Mẫu", "Dài", "Rộng", "Cao", "Chất liệu", "Giá từ"]}
        rows={[
          ["Bàn An", "120 cm", "75 cm", "74 cm", "Gỗ sồi", "6.900.000 ₫"],
          ["Bàn Mây", "160 cm", "80 cm", "75 cm", "Gỗ cao su", "8.400.000 ₫"],
        ]}
      />
    </div>
  </Kind>
)

function OtherParts() {
  return (
    <>
      <ArticleTable />
      <Kind title="Ô đánh dấu, công tắc, trang và tiến độ">
        <Label>
          <Checkbox />
          Chưa chọn
        </Label>
        <Label>
          <Checkbox defaultChecked />
          Đã chọn
        </Label>
        <Label>
          <Switch />
          Đang tắt
        </Label>
        <Label>
          <Switch defaultChecked />
          Đang bật
        </Label>
        <Badge variant="secondary">Bạn</Badge>
        <Pagination aria-label="Trang">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#trang-thai" aria-label="Trang trước" />
            </PaginationItem>
            {["1", "2", "3"].map((page) => (
              <PaginationItem key={page}>
                <PaginationLink href="#trang-thai" isActive={page === "2"}>
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#trang-thai" aria-label="Trang sau" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
        <Progress value={40} aria-label="Đang tải ảnh" className="w-full" />
      </Kind>
      <Card>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconQuestionMark aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Chưa có câu hỏi nào</EmptyTitle>
              <EmptyDescription>
                Viết câu khách hay hỏi nhất trước.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
      <StatePage
        icon={<IconQuestionMark />}
        title={<PageTitle>Không có trang này</PageTitle>}
        description="Địa chỉ có thể đã đổi."
      >
        <PageCode>7f3a9c</PageCode>
        <ButtonLink href="#trang-thai">Về trang đầu</ButtonLink>
      </StatePage>
    </>
  )
}

export function States() {
  return (
    <Block id="trang-thai" title="Trạng thái">
      <FieldStates />
      <ButtonStates />
      <ListParts />
      <RowStates />
      <OtherParts />
    </Block>
  )
}
