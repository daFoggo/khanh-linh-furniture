import {
  IconArmchair,
  IconArticle,
  IconChartBar,
  IconHome,
  IconKey,
  IconLayoutDashboard,
  IconMapPin,
  IconMessageQuestion,
  IconPercentage,
  IconSettings,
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
    link: linkOptions({ to: "/stats" }),
    title: m.stats_title,
    Icon: IconChartBar,
  },
  {
    link: linkOptions({ to: "/products" }),
    title: m.products_heading,
    Icon: IconArmchair,
  },
  {
    link: linkOptions({ to: "/promotions" }),
    title: m.promotions_title,
    Icon: IconPercentage,
  },
  {
    link: linkOptions({ to: "/rooms" }),
    title: m.rooms_heading,
    Icon: IconHome,
  },
  {
    link: linkOptions({ to: "/posts" }),
    title: m.posts_title,
    Icon: IconArticle,
  },
  {
    link: linkOptions({ to: "/faqs" }),
    title: m.faqs_title,
    Icon: IconMessageQuestion,
  },
  {
    link: linkOptions({ to: "/showrooms" }),
    title: m.showrooms_title,
    Icon: IconMapPin,
  },
  {
    link: linkOptions({ to: "/settings" }),
    title: m.settings_title,
    Icon: IconSettings,
    isForOwner: true,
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
