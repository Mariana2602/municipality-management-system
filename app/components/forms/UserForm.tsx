import { useEffect, useState } from "react"
import { UserType } from "@/app/types"

interface UserFormProps {
  initialData?: UserType | null
  onSubmit: (formData: UserType) => void
}

type FormState = Omit<UserType, "role_id"> & { role_id?: string }

type RoleOption = { role_id: number; role_name: string }

export default function UserForm({ initialData, onSubmit }: UserFormProps) {
  const [formData, setFormData] = useState<FormState>({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    role_id: "",
    is_active: true,
    user_id: undefined,
  })

  const [roles, setRoles] = useState<RoleOption[]>([])

  useEffect(() => {
    if (!initialData) return
    Promise.resolve().then(() => {
      setFormData({
        first_name: initialData.first_name,
        last_name: initialData.last_name,
        email: initialData.email,
        password: "",
        role_id: initialData.role_id ? String(initialData.role_id) : "",
        is_active: initialData.is_active ?? true,
        user_id: initialData.user_id,
      })
    })
  }, [initialData])

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res = await fetch("/api/role")
        const list: RoleOption[] = await res.json()
        setRoles(list)
      } catch (error) {
        console.error("Error loading roles", error)
      }
    }
    loadRoles()
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload: UserType = {
      ...(formData as unknown as UserType),
      role_id: formData.role_id ? Number(formData.role_id) : undefined,
    }
    if (!initialData && !payload.password) return
    if (initialData && !payload.password) {
      delete (payload as Partial<UserType>).password
    }
    onSubmit(payload)
  }

  return (
    <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
      <input type="hidden" name="user_id" value={formData.user_id ?? ""} readOnly />
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Nombre</label>
        <input
          required
          name="first_name"
          value={formData.first_name}
          onChange={handleChange}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      {!initialData && (
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Apellido</label>
          <input
            required
            name="last_name"
            value={formData.last_name}
            onChange={handleChange}
            className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
          />
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Email</label>
        <input
          required
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Contraseña {initialData ? "(dejar en blanco para no cambiar)" : ""}</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          required={!initialData}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-gray-300">Rol</label>
        <select
          required
          name="role_id"
          value={formData.role_id}
          onChange={handleChange}
          className="w-full mt-1 p-2 border border-slate-400 rounded-md dark:bg-slate-800 dark:border-slate-700 dark:text-white"
        >
          <option value="">Seleccione un rol</option>
          {roles.map((r) => (
            <option key={r.role_id} value={r.role_id}>{r.role_name}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2 mt-6">
        <input
          type="checkbox"
          name="is_active"
          checked={!!formData.is_active}
          onChange={handleChange}
          className="rounded"
        />
        <span className="text-sm text-slate-700 dark:text-gray-300">Activo</span>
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
