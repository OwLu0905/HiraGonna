"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Columns2, Grid3x3, PenLine, Pencil, Table2 } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const groups = [
  {
    label: "Hiragana",
    items: [
      { title: "練習", href: "/hiragana/practice", icon: Pencil },
      { title: "五十音表", href: "/hiragana/chart", icon: Table2 },
    ],
  },
  {
    label: "Katakana",
    items: [
      { title: "練習", href: "/katakana/practice", icon: Pencil },
      { title: "五十音表", href: "/katakana/chart", icon: Table2 },
    ],
  },
  {
    label: "對照",
    items: [
      { title: "平假名・片假名", href: "/kana/chart", icon: Columns2 },
      { title: "書寫練習（測試）", href: "/kana/write", icon: PenLine },
      { title: "空白五十音表", href: "/kana/blank", icon: Grid3x3 },
    ],
  },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar variant="floating">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary font-gothic text-lg text-primary-foreground">
            ひ
          </span>
          <span className="text-base font-semibold">HiraGonna</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={pathname === item.href}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}
