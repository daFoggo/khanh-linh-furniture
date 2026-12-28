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
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import {
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemGroupItem,
  ItemTitle,
} from "@workspace/ui/components/item"
import { PlainText } from "@workspace/ui/components/plain-text"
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

import { Block } from "./block"

const people = [
  { name: "Lan", email: "lan@example.test", status: "Đang dùng" },
  { name: "Tuấn", email: "tuan@example.test", status: "Đã khóa" },
  {
    name: "Nguyễn Hoàng Bảo Trâm Anh Thư Quỳnh Như",
    email: "nguyen.hoang.bao.tram.anh.thu.quynh.nhu@example.test",
    status: "Đang dùng",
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
        {people.map(({ name, email, status }) => (
          <TableRow key={email}>
            <TableHead scope="row" wrap>
              {name}
              <TableNote>{email}</TableNote>
            </TableHead>
            <TableCell>
              <Badge variant="secondary">{status}</Badge>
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
      <Sidebar collapsible="none">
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
      <People />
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
          {(["default", "outline", "muted", "panel"] as const).map(
            (variant) => (
              <ItemGroupItem key={variant} variant={variant}>
                <ItemContent>
                  <ItemTitle>{`Hàng ${variant}`}</ItemTitle>
                  <ItemDescription>Hệ thống, 04:57 29/12/2026</ItemDescription>
                </ItemContent>
              </ItemGroupItem>
            )
          )}
        </ItemGroup>
        <Card>
          <CardHeader>
            <CardTitle>Thẻ</CardTitle>
            <CardDescription>Một mảng đứng riêng.</CardDescription>
          </CardHeader>
          <CardContent>Nội dung của thẻ.</CardContent>
        </Card>
      </div>
    </Block>
  )
}
