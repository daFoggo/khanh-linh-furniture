import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { IconCheck, IconSearch } from "@tabler/icons-react"
import {
  InputGroup,
  InputGroupAddon,
} from "@workspace/ui/components/input-group"
import { cn } from "@workspace/ui/lib/utils"

function Command({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof CommandPrimitive> & {
  variant?: "default" | "plain"
}) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        variant === "plain"
          ? "flex size-full flex-col"
          : "flex size-full flex-col overflow-hidden rounded-card bg-popover text-popover-foreground ring-1 ring-foreground/10",
        className
      )}
      {...props}
    />
  )
}

function CommandInput({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="p-2">
      <InputGroup className="w-full">
        <InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </InputGroupAddon>
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            "w-full min-w-0 bg-transparent text-base outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed",
            className
          )}
          {...props}
        />
      </InputGroup>
    </div>
  )
}

function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("overflow-y-auto outline-none", className)}
      {...props}
    />
  )
}

function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn(
        "py-6 text-center text-sm text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn("overflow-hidden p-1 text-foreground", className)}
      {...props}
    />
  )
}

function CommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-xl p-2 text-sm outline-hidden select-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-field",
        className
      )}
      {...props}
    >
      {children}
      <IconCheck aria-hidden="true" className="ml-auto opacity-0" />
    </CommandPrimitive.Item>
  )
}

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
}
