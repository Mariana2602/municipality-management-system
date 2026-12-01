'use client'
import { useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { menuItems } from "@/app/lib/constants/SidebarItems";
import SidebarHeader from "./SidebarHeader";
import SidebarMenu from "./SidebarMenu";

type SidebarProps = {
  collapsed?: boolean;
  currentPage?: string | null;
  onPageChange?: (id: string) => void;
}

export default function Sidebar({ collapsed = false, currentPage, onPageChange }: SidebarProps) {
  const { data: session } = useSession()
  const roleName = String(session?.user?.role_name || "").trim().toLowerCase()
  const roleId = Number(session?.user?.role_id)
  const isAdmin = roleId === 1 || roleName === "administrador" || roleName === "admin" || roleName.includes("admin")
  const filteredMenuItems = menuItems.filter((item) => {
    if (isAdmin) return true
    return item.to !== "/dashboard/users" && item.to !== "/dashboard/role"
  })
  const initialActive = menuItems.find((i) => i.active)?.id ?? null
  const [internalActiveId, setInternalActiveId] = useState<string | null>(initialActive)
  const pathname = usePathname()
  const router = useRouter()

  const handleClick = (id: string, to?: string) => {
    setInternalActiveId(id);
    if (typeof onPageChange === "function") onPageChange(id);
    if (to) router.push(to);
  }

  const derivedActiveId = filteredMenuItems.find((item) => item.to && pathname?.startsWith(item.to))?.id ?? null;
  const activeId = currentPage ?? derivedActiveId ?? internalActiveId

  return (
    <div className={`${collapsed ? "w-20" : "w-72"} shrink-0 h-full min-h-0 bg-blue-100 dark:bg-slate-900 backdrop-blur-xl flex flex-col relative z-20 overflow-hidden`}>
      <SidebarHeader collapsed={collapsed} />
      <SidebarMenu
        menuItems={filteredMenuItems}
        activeId={activeId}
        collapsed={collapsed}
        onItemClick={handleClick}
      />
    </div>
  )
}