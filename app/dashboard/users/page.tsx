'use client'

import { useCallback, useEffect, useState } from "react"
import { Eye, PenLine, Plus, Search, Trash2, X } from "lucide-react"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import UserForm from "@/app/components/forms/UserForm"
import UserDetails from "@/app/components/details/UserDetails"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/app/components/ui"
import { RoleType, UserType } from "@/app/types"

export default function UsersPage() {
  const [users, setUsers] = useState<UserType[]>([])
  const [roles, setRoles] = useState<RoleType[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("")
  const [isLoading, setIsLoading] = useState(true)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<UserType | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })

  const fetchRoles = useCallback(async () => {
    try {
      const res = await fetch("/api/role")
      const data: RoleType[] = await res.json()
      setRoles(data)
    } catch (error) {
      console.error("Error loading roles", error)
    }
  }, [])

  const fetchUsers = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (searchTerm) {
        params.set("first_name", searchTerm)
        params.set("last_name", searchTerm)
        params.set("email", searchTerm)
      }
      if (roleFilter) params.set("role_id", roleFilter)
      if (activeFilter) params.set("is_active", activeFilter)

      const query = params.toString()
      const res = await fetch(query ? `/api/users?${query}` : "/api/users")
      const data: UserType[] = await res.json()

      let normalized = data
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        normalized = data.filter((u) => (
          `${u.first_name} ${u.last_name}`.toLowerCase().includes(term) ||
          (u.email ?? "").toLowerCase().includes(term)
        ))
      }

      setUsers(normalized)
    } catch (error) {
      console.error("Error loading users", error)
    } finally {
      setIsLoading(false)
    }
  }, [activeFilter, roleFilter, searchTerm])

  useEffect(() => {
    fetchRoles()
  }, [fetchRoles])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleCreate = () => {
    setSelectedUser(null)
    setModalMode("create")
  }

  const handleView = (user: UserType) => {
    setSelectedUser(user)
    setModalMode("view")
  }

  const handleEdit = (user: UserType) => {
    setSelectedUser(user)
    setModalMode("edit")
  }

  const handleClose = () => {
    setModalMode(null)
    setSelectedUser(null)
  }

  const handleSaveUser = async (formData: UserType) => {
    try {
      const isEditing = modalMode === "edit"
      const targetId = isEditing ? (selectedUser?.user_id ?? formData.user_id) : undefined
      const url = isEditing && targetId ? `/api/users/${targetId}` : "/api/users"
      const method = isEditing ? "PATCH" : "POST"
      const payload = isEditing ? formData : [formData]

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      })

      if (res.ok) {
        await fetchUsers()
        handleClose()
        setSuccessModal({ open: true, message: isEditing ? "Usuario actualizado" : "Usuario creado" })
      } else {
        setWarningModal({ open: true, message: "No se pudo guardar el usuario" })
      }
    } catch (error) {
      console.error("Error al guardar usuario", error)
      setWarningModal({ open: true, message: "Error al guardar usuario" })
    }
  }

  const handleDeleteClick = (user: UserType) => {
    setUserToDelete(user)
    setConfirmDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!userToDelete?.user_id) return
    try {
      const res = await fetch(`/api/users/${userToDelete.user_id}`, { method: "DELETE", credentials: "include" })
      if (res.ok) {
        await fetchUsers()
        setSuccessModal({ open: true, message: "Usuario eliminado" })
      } else {
        setWarningModal({ open: true, message: "No se puede eliminar este usuario" })
      }
    } catch (error) {
      console.error("Error al eliminar usuario", error)
      setWarningModal({ open: true, message: "No se pudo eliminar este usuario" })
    } finally {
      setConfirmDeleteOpen(false)
      setUserToDelete(null)
    }
  }

  const handleCancelDelete = () => {
    setConfirmDeleteOpen(false)
    setUserToDelete(null)
  }

  const closeSuccessModal = () => setSuccessModal({ open: false, message: "" })
  const closeWarningModal = () => setWarningModal({ open: false, message: "" })

  return (
    <div className="space-y-6">
      <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-2xl">Gestión de Usuarios</CardTitle>
            <p className="text-sm text-slate-500">Administra cuentas y roles del sistema</p>
          </div>
          <Button onClick={handleCreate}>
            <Plus size={18} /> Nuevo usuario
          </Button>
        </CardHeader>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  className="pl-9"
                  placeholder="Nombre, apellido o email"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Rol</label>
              <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">Todos</option>
                {roles.map((role) => (
                  <option key={role.role_id} value={role.role_id}>{role.role_name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Estado</label>
              <Select value={activeFilter} onChange={(e) => setActiveFilter(e.target.value as "true" | "false" | "")}> 
                <option value="">Todos</option>
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {searchTerm && (
              <Badge>
                Búsqueda: {searchTerm}
                <X size={12} className="ml-1 cursor-pointer" onClick={() => setSearchTerm("")} />
              </Badge>
            )}
            {roleFilter && (
              <Badge>
                Rol: {roles.find((r) => String(r.role_id) === roleFilter)?.role_name}
                <X size={12} className="ml-1 cursor-pointer" onClick={() => setRoleFilter("")} />
              </Badge>
            )}
            {activeFilter && (
              <Badge>
                Estado: {activeFilter === "true" ? "Activo" : "Inactivo"}
                <X size={12} className="ml-1 cursor-pointer" onClick={() => setActiveFilter("")} />
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Listado</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                <th className="px-4 py-3 font-semibold">Nombre</th>
                <th className="px-4 py-3 font-semibold">Apellido</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Rol</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold text-right">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading && (
                <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td colSpan={6} className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 py-10 text-center text-slate-500">
                    Cargando usuarios...
                  </td>
                </tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td colSpan={6} className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 py-10 text-center text-slate-500">
                    No se encontraron registros.
                  </td>
                </tr>
              )}
              {!isLoading && users.map((user) => (
                <tr key={user.user_id ?? user.email} className="border-b border-slate-100 last:border-0 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 font-semibold text-slate-900 dark:text-white">
                    {user.first_name}
                  </td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200">{user.last_name}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200">{user.email}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200">{user.role || "N/A"}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200">{user.is_active ? "Activo" : "Inactivo"}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleView(user)} title="Ver" className="text-blue-600 hover:text-blue-700"><Eye size={18} /></button>
                      <button onClick={() => handleEdit(user)} title="Editar" className="text-amber-500 hover:text-amber-600"><PenLine size={18} /></button>
                      <button onClick={() => handleDeleteClick(user)} title="Eliminar" className="text-red-500 hover:text-red-600"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>

      <DataModal
        isOpen={modalMode !== null}
        onClose={handleClose}
        title={
          modalMode === "view" ? "Detalles del Usuario" :
          modalMode === "edit" ? "Editar Usuario" :
          "Registrar Nuevo Usuario"
        }
      >
        {modalMode === "view" ? (
          <UserDetails data={selectedUser} />
        ) : (
          <UserForm
            initialData={selectedUser}
            onSubmit={handleSaveUser}
          />
        )}
      </DataModal>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              ¿Seguro que deseas eliminar a {userToDelete?.first_name} {userToDelete?.last_name}? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-3">
              <Button onClick={handleCancelDelete} className="bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700">Cancelar</Button>
              <Button onClick={handleConfirmDelete} className="bg-red-600 hover:bg-red-700">Eliminar</Button>
            </div>
          </div>
        </div>
      )}

      {successModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800 text-center">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Operación exitosa</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{successModal.message}</p>
            <Button onClick={closeSuccessModal}>Aceptar</Button>
          </div>
        </div>
      )}

      <WarningModal
        isOpen={warningModal.open}
        message={warningModal.message}
        onClose={closeWarningModal}
      />
    </div>
  )
}
