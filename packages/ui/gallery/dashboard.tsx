import {
  IconDots,
  IconInfoCircle,
  IconKey,
  IconLayoutDashboard,
  IconMessageQuestion,
} from "@tabler/icons-react"
import {
  Alert,
  AlertDescription,
  AlertRegion,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { CropFrame } from "@workspace/ui/components/crop-frame"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import {
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemGroupItem,
  ItemLink,
  ItemLinks,
  ItemTitle,
} from "@workspace/ui/components/item"
import { EmailText, PlainText } from "@workspace/ui/components/plain-text"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTitle,
  SidebarUser,
} from "@workspace/ui/components/sidebar"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { Status } from "@workspace/ui/components/status"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNote,
  TableRow,
} from "@workspace/ui/components/table"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useState } from "react"

import { Block } from "./block"
import roomChair from "./img/ghe-trong-phong.webp"

const people = [
  { name: "Lan", email: "lan@example.test", isLocked: false },
  { name: "Tuấn", email: "tuan@example.test", isLocked: true },
  {
    name: "Nguyễn Hoàng Bảo Trâm Anh Thư Quỳnh Như",
    email: "nguyen.hoang.bao.tram.anh.thu.quynh.nhu@example.test",
    isLocked: false,
  },
]

function People() {
  return (
    <Table aria-label="Người dùng">
      <TableHeader>
        <TableRow>
          <TableHead>Tên</TableHead>
          <TableHead>Trạng thái</TableHead>
          <TableHead>
            <VisuallyHidden>Sửa</VisuallyHidden>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.map(({ name, email, isLocked }) => (
          <TableRow key={email}>
            <TableHead scope="row" wrap>
              {name}
              <TableNote>
                <EmailText>{email}</EmailText>
              </TableNote>
            </TableHead>
            <TableCell>
              <Status variant={isLocked ? "locked" : "on"}>
                {isLocked ? "Đã khóa" : "Đang dùng"}
              </Status>
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Việc với ${name}`}
              >
                <IconDots aria-hidden="true" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

const pages = [
  { name: "Tổng quan", Icon: IconLayoutDashboard },
  { name: "Câu hỏi", Icon: IconMessageQuestion, isOpen: true },
  { name: "Mật khẩu", Icon: IconKey },
]

function Menu() {
  return (
    <SidebarProvider className="min-h-0">
      <Sidebar collapsible="none" label="Điều hướng">
        <SidebarHeader>
          <SidebarTitle>Khánh Linh</SidebarTitle>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {pages.map(({ name, Icon, isOpen }) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton aria-current={isOpen && "page"}>
                    <Icon aria-hidden="true" />
                    <SidebarLabel>{name}</SidebarLabel>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenuButton size="lg">
            <Avatar>
              <AvatarFallback>L</AvatarFallback>
            </Avatar>
            <SidebarUser name="Lan" detail="lan@example.test" />
          </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
    </SidebarProvider>
  )
}

export function Dashboard() {
  return (
    <Block id="dashboard" title="Dashboard">
      <Menu />
      <Card>
        <CardContent>
          <People />
        </CardContent>
      </Card>
      <div className="flex max-w-xl flex-col gap-4">
        <PlainText weight="medium">Bao lâu thì nhận được hàng?</PlainText>
        <PlainText>
          {"Trong nội thành: 2 đến 4 ngày.\nTỉnh khác: 5 đến 9 ngày."}
        </PlainText>
        <SkeletonText label="Đang đọc câu trả lời" />
        <Alert role="note">
          <IconInfoCircle aria-hidden="true" />
          <AlertDescription>
            Phiên đã kết thúc. Hãy đăng nhập lại.
          </AlertDescription>
        </Alert>
        <FailureAlert>Không lưu được. Hãy thử lại.</FailureAlert>
        <AlertRegion label="Bản mới">
          <AlertTitle>Bản mới</AlertTitle>
          <AlertDescription>
            Lưu lại thì chữ của bạn thay bản này.
          </AlertDescription>
        </AlertRegion>
        <ItemGroup>
          {["Đã sửa", "Đã thêm"].map((name) => (
            <ItemGroupItem key={name}>
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>Hệ thống, 04:57 29/12/2026</ItemDescription>
              </ItemContent>
            </ItemGroupItem>
          ))}
        </ItemGroup>
        <ItemLinks aria-label="Việc">
          {pages.map(({ name }) => (
            <ItemLink
              key={name}
              render={<a href="#dashboard" aria-label={name} />}
            >
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>Mở trang này.</ItemDescription>
              </ItemContent>
            </ItemLink>
          ))}
        </ItemLinks>
        <Status variant="off">Đang ẩn</Status>
        <Card>
          <CardHeader>
            <CardTitle>Thẻ</CardTitle>
            <CardDescription>Một mảng đứng riêng.</CardDescription>
          </CardHeader>
          <CardContent>Nội dung của thẻ.</CardContent>
        </Card>
        <CropFrameDemo />
      </div>
    </Block>
  )
}

function CropFrameDemo() {
  const [box, setBox] = useState({ x: 100, y: 100, width: 800, height: 800 })
  return (
    <CropFrame
      src={roomChair}
      width={1200}
      height={1200}
      alt="Ghế trong phòng"
      value={box}
      labels={{
        frame: "Khung cắt món đồ",
        nw: "Góc trên trái",
        ne: "Góc trên phải",
        sw: "Góc dưới trái",
        se: "Góc dưới phải",
      }}
      onChange={setBox}
    />
  )
}
