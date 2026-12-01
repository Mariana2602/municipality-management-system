import { Citizen } from "@/app/types"
import { useEffect, useState } from "react"
import SearchableSelect from "@/app/components/citizen/SearchableSelect"

interface CitizenFormProps {
  initialData?: Citizen | null
  onSubmit: (formData: Citizen) => void
}

type FormState = Omit<Citizen, "id_community" | "campaigns"> & {
  id_community?: string
  citizen_id?: number
}

type ApiCommunity = { community_id: number; full_name: string }

export default function CitizenForm({ initialData, onSubmit }: CitizenFormProps) {
  const normalizeSexValue = (value?: string | null) => {
    const normalized = String(value ?? "").trim().toLowerCase()
    if (!normalized) return ""
    if (normalized === "masculino" || normalized === "m" || normalized === "male") return "Masculino"
    if (normalized === "femenino" || normalized === "f" || normalized === "female") return "Femenino"
    if (normalized === "otro" || normalized === "other") return "Otro"
    return value ?? ""
  }

  const [formData, setFormData] = useState<FormState>({
    first_name: "",
    last_name: "",
    dni: "",
    sex: "",
    birthdate: "",
    phone_number: "",
    email: "",
    occupation: "",
    address: "",
    municipality: "",
    sector: "",
    polling_station: "",
    promoter_name: "",
    vip: false,
    id_community: "",
    citizen_id: undefined,
  })

  const [communities, setCommunities] = useState<ApiCommunity[]>([])
  const [distinctValues, setDistinctValues] = useState<{
    pollingStations: string[]
    sectors: string[]
    municipalities: string[]
    promoterNames: string[]
  }>({ pollingStations: [], sectors: [], municipalities: [], promoterNames: [] })

  useEffect(() => {
    fetch("/api/citizen/distinct-values")
      .then(r => r.ok ? r.json() : {})
      .then(d => setDistinctValues(d as typeof distinctValues))
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (!initialData) return
    const idCommunityStr = initialData.id_community != null ? String(initialData.id_community) : ""
    const birthdateValue = (() => {
      if (!initialData.birthdate) return ""
      const match = String(initialData.birthdate).match(/^(\d{4})-(\d{2})-(\d{2})/)
      if (match) return `${match[1]}-${match[2]}-${match[3]}`
      const date = new Date(initialData.birthdate)
      if (Number.isNaN(date.getTime())) return ""
      const y = date.getUTCFullYear()
      const m = String(date.getUTCMonth() + 1).padStart(2, "0")
      const d = String(date.getUTCDate()).padStart(2, "0")
      return `${y}-${m}-${d}`
    })()
    Promise.resolve().then(() => {
      setFormData({
        first_name: initialData.first_name,
        last_name: initialData.last_name,
        dni: initialData.dni,
        sex: normalizeSexValue(initialData.sex),
        birthdate: birthdateValue,
        phone_number: initialData.phone_number ?? "",
        email: initialData.email ?? "",
        occupation: initialData.occupation ?? "",
        address: initialData.address ?? "",
        municipality: initialData.municipality ?? "",
        sector: initialData.sector ?? "",
        polling_station: initialData.polling_station ?? "",
        promoter_name: initialData.promoter_name ?? "",
        vip: initialData.vip ?? false,
        id_community: idCommunityStr,
        community: initialData.community,
        citizen_id: initialData.citizen_id,
      })
    })
  }, [initialData])

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const res = await fetch("/api/community")
        const list: ApiCommunity[] = await res.json()
        setCommunities(list)
      } catch (e) {
        console.error("Error cargando comunidades:", e)
      }
    }
    fetchCommunities()
  }, [])

  useEffect(() => {
    if (!initialData) return
    if (!formData.id_community && initialData.community?.name) {
      const match = communities.find((c) => c.full_name === initialData.community?.name)
      if (match) {
        Promise.resolve().then(() => {
          setFormData((prev) => ({ ...prev, id_community: String(match.community_id) }))
        })
      }
    }
  }, [initialData, communities, formData.id_community])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    if (name === "vip" && type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        vip: checked,
        promoter_name: checked ? prev.promoter_name : "",
      }))
      return
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const isVip = formData.vip === true
    const promoterName = String(formData.promoter_name || "").trim()
    const hasPromoter = isVip && promoterName.length > 0 && promoterName.toLowerCase() !== "sin promotor asignado"
    const emailValue = String(formData.email ?? "").trim()
    const payload: Citizen = {
      citizen_id: formData.citizen_id,
      first_name: formData.first_name,
      last_name: formData.last_name,
      dni: formData.dni,
      sex: normalizeSexValue(formData.sex),
      birthdate: formData.birthdate ? new Date(`${formData.birthdate}T12:00:00Z`).toISOString() : undefined,
      phone_number: formData.phone_number,
      email: emailValue ? emailValue : undefined,
      occupation: formData.occupation,
      address: formData.address,
      municipality: formData.municipality,
      sector: formData.sector,
      polling_station: formData.polling_station,
      // Si es VIP y tiene promotor, guardamos el nombre; si no, limpiamos el campo
      promoter_name: hasPromoter ? promoterName : "Sin promotor asignado",
      // vip proviene directamente del checkbox — el promotor es un dato extra, no lo determina
      vip: isVip,
      id_community: formData.id_community ? Number(formData.id_community) : undefined,
    }
    onSubmit(payload)
  }

  return (
    <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
      <input type="hidden" name="citizen_id" value={formData.citizen_id ?? ""} readOnly />
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Nombres</label>
        <input
          required
          type="text"
          name="first_name"
          onChange={handleChange}
          value={formData.first_name}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <SearchableSelect
          label="Municipio"
          value={formData.municipality || ""}
          onChange={(v) => setFormData(prev => ({ ...prev, municipality: v }))}
          options={distinctValues.municipalities}
          placeholder="Buscar o escribir municipio..."
        />
      </div>
      <div>
        <SearchableSelect
          label="Sector"
          value={formData.sector || ""}
          onChange={(v) => setFormData(prev => ({ ...prev, sector: v }))}
          options={distinctValues.sectors}
          placeholder="Buscar o escribir sector..."
        />
      </div>
      <div>
        <SearchableSelect
          label="Centro de Votación"
          value={formData.polling_station || ""}
          onChange={(v) => setFormData(prev => ({ ...prev, polling_station: v }))}
          options={distinctValues.pollingStations}
          placeholder="Buscar o escribir centro..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Sexo</label>
        <select
          required
          name="sex"
          onChange={handleChange}
          value={formData.sex}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        >
          <option value="">Seleccione...</option>
          <option value="Masculino">Masculino</option>
          <option value="Femenino">Femenino</option>
          <option value="Otro">Otro</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Fecha de Nacimiento</label>
        <input
          required
          type="date"
          name="birthdate"
          onChange={handleChange}
          value={formData.birthdate}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Teléfono</label>
        <input
          required
          type="text"
          name="phone_number"
          onChange={handleChange}
          value={formData.phone_number}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Email</label>
        <input
          type="email"
          name="email"
          onChange={handleChange}
          value={formData.email}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Ocupación</label>
        <input
          required
          type="text"
          name="occupation"
          onChange={handleChange}
          value={formData.occupation}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Cédula de Identidad</label>
        <input
          required
          type="text"
          name="dni"
          onChange={handleChange}
          value={formData.dni}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <SearchableSelect
          label="Nombre del promotor"
          value={formData.promoter_name || ""}
          onChange={(v) => setFormData(prev => ({ ...prev, promoter_name: v }))}
          options={distinctValues.promoterNames}
          placeholder="Buscar o escribir promotor..."
        />
      </div>
      <div className="flex items-center gap-2 mt-6">
        <input
          type="checkbox"
          name="vip"
          checked={!!formData.vip}
          onChange={handleChange}
          className="rounded"
        />
        <span className="text-sm text-slate-700 dark:text-gray-300">VIP</span>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Comunidad</label>
        <select
          required
          name="id_community"
          onChange={handleChange}
          value={String(formData.id_community || "")}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        >
          <option value="">Seleccione comunidad...</option>
          {communities.map((c) => (
            <option key={c.community_id} value={c.community_id}>
              {c.full_name}
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Dirección Exacta</label>
        <textarea
          required
          name="address"
          onChange={handleChange}
          value={formData.address}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        ></textarea>
      </div>

      <div className="p-6 border-t border-gray-300 dark:border-slate-800 flex justify-end gap-3 md:col-span-2">
        <button
          type="submit"
          className="bg-blue-300 text-gray-700 px-6 py-2 rounded-lg font-bold hover:bg-blue-400 dark:bg-blue-500 dark:text-white dark:hover:bg-blue-600"
        >
          {initialData ? "Guardar Cambios" : "Registrar"}
        </button>
      </div>
    </form>
  )
}