'use client'

import type { ComponentType } from "react"
import { signOut } from "next-auth/react"
import { LogOut } from "lucide-react"
import SidebarNavItem from "./SidebarNavItem"

type MenuItem = {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  to?: string;
  active?: boolean;
};

type SidebarMenuProps = {
  menuItems: MenuItem[];
  activeId?: string | null;
  collapsed?: boolean;
  onItemClick: (id: string, to?: string) => void;
};

export default function SidebarMenu({ menuItems, activeId, collapsed = false, onItemClick }: SidebarMenuProps) {
  return (
    <nav className="flex flex-1 min-h-0 flex-col p-4 space-y-4">
      <div className="flex-1 min-h-0 space-y-2 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {menuItems.map((item) => {
          const isActive = activeId ? activeId === item.id : !!item.active;
          return (
            <SidebarNavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              collapsed={collapsed}
              isActive={isActive}
              onClick={() => onItemClick(item.id, item.to)}
            />
          )
        })}
      </div>
      <div className="shrink-0 pt-2">
        <SidebarNavItem
          label="Cerrar sesión"
          icon={LogOut}
          collapsed={collapsed}
          isActive={false}
          variant="danger"
          onClick={() => signOut()}
        />
      </div>
    </nav>
  )
}
