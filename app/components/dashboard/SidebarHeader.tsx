import Image from "next/image"

type SidebarHeaderProps = {
  collapsed?: boolean;
};

export default function SidebarHeader({ collapsed = false }: SidebarHeaderProps) {
  return (
    <div className="p-5 overflow-visible">
      <div className={`flex items-center ${collapsed ? "justify-center" : "space-x-3"}`}>
        {/* logo section */}
        <div className="w-10 h-10 flex items-center justify-center">
          <Image
            src="/logo.png"   
            alt="San Diego Logo"
            width={500}           
            height={500}
          />
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white">SIS</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Desarrollo Social - Data Social</p>
          </div>
        )}
      </div>
    </div>
  )
}