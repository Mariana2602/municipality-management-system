import { UserType } from "@/app/types"

function DataField({ label, value }: { label: string; value: string | number | boolean | null | undefined }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-tight">{label}</span>
      <span className="text-base font-semibold text-slate-700 dark:text-slate-200">{value ?? ""}</span>
    </div>
  )
}

export default function UserDetails({ data }: { data: UserType | null }) {
  if (!data) return <p className="text-center p-8">Cargando datos...</p>

  return (
    <div className="p-8 overflow-y-auto space-y-8">
      <section>
        <div className="flex items-center gap-2 mb-4 text-slate-600 dark:text-blue-400">
          <h4 className="font-bold uppercase tracking-wider text-sm">Información del usuario</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 dark:bg-slate-800/30 p-5 rounded-xl border border-slate-100 dark:border-slate-800">
          <DataField label="Nombre" value={`${data.first_name} ${data.last_name}`} />
          <DataField label="Email" value={data.email} />
          <DataField label="Rol" value={data.role ?? data.role_id ?? ""} />
          <DataField label="Activo" value={data.is_active ? "Sí" : "No"} />
        </div>
      </section>
    </div>
  )
}
