import type { Icon } from "@tabler/icons-react"
import { Link, useHydrated } from "@tanstack/react-router"
import type { Role } from "@workspace/db/user"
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
  SidebarNav,
  SidebarTitle,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import type { ReactElement, ReactNode } from "react"

import { env } from "@/env"
import { menuFor } from "@/lib/menu"
import { m } from "@/paraglide/messages"

function Entry({
  link,
  title,
  Icon,
}: {
  link: ReactElement
  title: string
  Icon: Icon
}) {
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={title}
        render={link}
        onClick={() => {
          setOpenMobile(false)
        }}
      >
        <Icon aria-hidden="true" />
        <SidebarLabel>{title}</SidebarLabel>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function AppSidebar({
  role,
  children,
}: {
  role: Role
  children: ReactNode
}) {
  const hydrated = useHydrated()

  return (
    <Sidebar collapsible="icon" label={m.nav_label()}>
      <SidebarHeader>
        <div className="flex items-center">
          <SidebarTitle>{env.VITE_APP_TITLE}</SidebarTitle>
          <SidebarTrigger label={m.nav_toggle()} disabled={!hydrated} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarNav aria-label={m.nav_label()}>
          <SidebarGroup>
            <SidebarMenu>
              {menuFor(role).map(({ link, title, Icon }) => (
                <Entry
                  key={link.to}
                  link={<Link {...link} />}
                  title={title()}
                  Icon={Icon}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarNav>
      </SidebarContent>
      <SidebarFooter>{children}</SidebarFooter>
    </Sidebar>
  )
}
