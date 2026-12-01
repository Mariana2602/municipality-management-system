import { Citizen } from "@/app/types"

function DataField({ label, value }: { label: string; value: string | undefined | null }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-tight">{label}</span>
      <span className="text-base font-semibold text-slate-700 dark:text-slate-200">{value}</span>
    </div>
  )
}

export default function CitizenDetails({ data }: { data: Citizen | null }) {
  if (!data) return <p className="text-center p-8">Cargando datos...</p>;

  const normalizeNamePart = (value?: string | null) => {
    const text = String(value ?? "").trim()
    if (!text) return ""
    const withoutTrailingUnderscore = text.replace(/\s*_+\s*$/g, "").trim()
    if (!withoutTrailingUnderscore || /^_+$/.test(withoutTrailingUnderscore)) return ""
    return withoutTrailingUnderscore
  }

  const fullName = [normalizeNamePart(data.first_name), normalizeNamePart(data.last_name)].filter(Boolean).join(" ") || "--"

  const formatBirthdate = (value?: string | null) => {
    if (!value) return "--"
    const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
    const date = match
      ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
      : new Date(value)
    if (Number.isNaN(date.getTime())) return String(value)
    return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date)
  }

  return (
    <div className="p-8 overflow-y-auto space-y-8">
      {/* SECCIÓN 1: Información Personal */}
      <section>
        <div className="flex items-center gap-2 mb-4 text-slate-600 dark:text-blue-400">
          <h4 className="font-bold uppercase tracking-wider text-sm">Información Personal</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 dark:bg-slate-800/30 p-5 rounded-xl border border-slate-100 dark:border-slate-800">
          <DataField label="Nombre Completo" value={fullName} />
          <DataField label="Cédula de Identidad" value={data.dni} />
          <DataField label="Sexo" value={data.sex} />
          <DataField label="Fecha de Nacimiento" value={formatBirthdate(data.birthdate)} />
          <DataField label="Ocupación" value={data.occupation} />
          <DataField label="Promotor" value={data.promoter_name || "Sin promotor asignado"} />
          <DataField label="VIP" value={data.vip ? "Sí" : "No"} />
        </div>
      </section>

      {/* SECCIÓN 2: Contacto y Residencia */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4 text-slate-600 dark:text-green-400">
            <h4 className="font-bold uppercase tracking-wider text-sm">Contacto</h4>
          </div>
          <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-5 rounded-xl border border-slate-100 dark:border-slate-800">
            <DataField label="Email" value={data.email || "No tiene correo"} />
            <DataField label="Teléfono" value={data.phone_number} />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2 mb-4 text-slate-600 dark:text-amber-400">
            <h4 className="font-bold uppercase tracking-wider text-sm">Residencia</h4>
          </div>
          <div className="space-y-3 bg-slate-50 dark:bg-slate-800/30 p-5 rounded-xl border border-slate-100 dark:border-slate-800">
            <DataField label="Comunidad" value={`${data.sector}, ${data.municipality}`} />
            <DataField label="Dirección" value={data.address} />
          </div>
        </div>
      </section>

      {/* SECCIÓN 3: Datos Electorales / Comunidad */}
      <section className="pt-4 border-t border-slate-300 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-center">
          <div className="bg-slate-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-50 dark:border-blue-800">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase italic">Centro de Votación</span>
            <p className="text-slate-800 dark:text-slate-200 font-medium mt-1">{data.polling_station || "Sin asignar"}</p>
          </div>
          <div className="bg-slate-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-50 dark:border-purple-800">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase italic">Sector</span>
            <p className="text-slate-800 dark:text-slate-200 font-medium mt-1">{data.community?.name || "Sin asignar"}</p>
          </div>
        </div>
      </section>

    </div>
  )
}
