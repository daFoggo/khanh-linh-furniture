import {
  IconArmchair,
  IconKey,
  IconLayoutDashboard,
  IconMessageQuestion,
  IconUsers,
} from "@tabler/icons-react"
import { linkOptions } from "@tanstack/react-router"
import type { Role } from "@workspace/db/user"

import { m } from "@/paraglide/messages"

const pages = [
  {
    link: linkOptions({
      to: "/",
      activeOptions: { exact: true, includeSearch: false },
    }),
    title: m.home_title,
    Icon: IconLayoutDashboard,
  },
  {
    link: linkOptions({ to: "/products" }),
    title: m.products_heading,
    Icon: IconArmchair,
  },
  {
    link: linkOptions({ to: "/faqs" }),
    title: m.faqs_title,
    Icon: IconMessageQuestion,
  },
  {
    link: linkOptions({ to: "/accounts" }),
    title: m.accounts_title,
    Icon: IconUsers,
    isForOwner: true,
  },
  {
    link: linkOptions({ to: "/password" }),
    title: m.password_title,
    Icon: IconKey,
  },
]

export const menuFor = (role: Role | undefined) =>
  pages.filter(({ isForOwner }) => !isForOwner || role === "owner")
