'use client'

import { useCallback, useEffect, useState } from "react"
import { Eye, PenLine, Plus, Search, Trash2, X } from "lucide-react"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import RoleForm from "@/app/components/forms/RoleForm"
import RoleDetails from "@/app/components/details/RoleDetails"
import { RoleType } from "@/app/types"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/app/components/ui"

export default function RolePage() {
  const [roles, setRoles] = useState<RoleType[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
  const [selectedRole, setSelectedRole] = useState<RoleType | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [roleToDelete, setRoleToDelete] = useState<RoleType | null>(null)
  const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
  const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })

  const fetchRoles = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.set("role_name", searchTerm)
      const qs = params.toString()
      const res = await fetch(qs ? `/api/role?${qs}` : "/api/role")
      const data: RoleType[] = await res.json()

      let normalized = data
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        normalized = data.filter((r) => r.role_name.toLowerCase().includes(term))
      }

      setRoles(normalized)
    } catch (error) {
      console.error("Error loading roles", error)
    } finally {
      setIsLoading(false)
    }
  }, [searchTerm])

  useEffect(() => {
    fetchRoles()
  }, [fetchRoles])

  const handleCreate = () => {
    setSelectedRole(null)
    setModalMode("create")
  }

  const handleView = (role: RoleType) => {
    setSelectedRole(role)
    setModalMode("view")
  }

  const handleEdit = (role: RoleType) => {
    setSelectedRole(role)
    setModalMode("edit")
  }

  const handleClose = () => {
    setModalMode(null)
    setSelectedRole(null)
  }

  const handleSaveRole = async (formData: RoleType) => {
    try {
      const isEditing = modalMode === "edit"
      const targetId = isEditing ? (selectedRole?.role_id ?? formData.role_id) : undefined
      const url = isEditing ? `/api/role/${targetId}` : "/api/role"
      const method = isEditing ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        credentials: 'include',
      })

      if (res.ok) {
        await fetchRoles()
        handleClose()
        setSuccessModal({ open: true, message: isEditing ? "Rol actualizado" : "Rol creado" })
      } else {
        console.error("Error en la respuesta del servidor")
      }
    } catch (error) {
      console.error("Error al guardar rol", error)
    }
  }

  const handleDeleteClick = (role: RoleType) => {
    setRoleToDelete(role)
    setConfirmDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!roleToDelete?.role_id) return
    try {
      const res = await fetch(`/api/role/${roleToDelete.role_id}`, { method: "DELETE", credentials: 'include' })
      if (res.ok) {
        await fetchRoles()
        setSuccessModal({ open: true, message: "Rol eliminado" })
      } else {
        setWarningModal({ open: true, message: "No se puede eliminar porque el rol está asociado a otros datos." })
      }
    } catch {
      setWarningModal({ open: true, message: "No se puede eliminar porque el rol está asociado a otros datos." })
    } finally {
      setConfirmDeleteOpen(false)
      setRoleToDelete(null)
    }
  }

  const handleCancelDelete = () => {
    setConfirmDeleteOpen(false)
    setRoleToDelete(null)
  }

  const closeSuccessModal = () => setSuccessModal({ open: false, message: "" })
  const closeWarningModal = () => setWarningModal({ open: false, message: "" })

  return (
    <div className="space-y-6">
      <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-2xl">Gestión de Roles</CardTitle>
            <p className="text-sm text-slate-500">Configura roles y permisos</p>
          </div>
          {/* <Button onClick={handleCreate}>
            <Plus size={18} /> Nuevo rol
          </Button> */}
        </CardHeader>
      </Card>

      {/* <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">Buscar</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Nombre del rol"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {searchTerm && (
              <Badge>
                Nombre: {searchTerm}
                <X size={12} className="ml-1 cursor-pointer" onClick={() => setSearchTerm("")} />
              </Badge>
            )}
          </div>
        </CardContent>
      </Card> */}

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Listado</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                <th className="px-4 py-3 font-semibold">Nombre</th>
                <th className="px-4 py-3 font-semibold">Descripción</th>
                <th className="px-4 py-3 font-semibold text-right">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading && (
                <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td colSpan={3} className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 py-10 text-center text-slate-500">
                    Cargando roles...
                  </td>
                </tr>
              )}
              {!isLoading && roles.length === 0 && (
                <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td colSpan={3} className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 py-10 text-center text-slate-500">
                    No se encontraron registros.
                  </td>
                </tr>
              )}
              {!isLoading && roles.map((role) => (
                <tr key={role.role_id ?? role.role_name} className="border-b border-slate-100 last:border-0 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 font-semibold text-slate-900 dark:text-white">
                    {role.role_name}
                  </td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200">{role.description || ""}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-200 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleView(role)} title="Ver" className="text-blue-600 hover:text-blue-700"><Eye size={18} /></button>
                      {/* <button onClick={() => handleEdit(role)} title="Editar" className="text-amber-500 hover:text-amber-600"><PenLine size={18} /></button>
                      <button onClick={() => handleDeleteClick(role)} title="Eliminar" className="text-red-500 hover:text-red-600"><Trash2 size={18} /></button> */}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <DataModal
        isOpen={modalMode !== null}
        onClose={handleClose}
        title={
          modalMode === "view" ? "Detalles del Rol" :
          modalMode === "edit" ? "Editar Rol" :
          "Registrar Rol"
        }
      >
        {modalMode === "view" ? (
          <RoleDetails data={selectedRole} />
        ) : (
          <RoleForm initialData={selectedRole} onSubmit={handleSaveRole} />
        )}
      </DataModal>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              ¿Seguro que deseas eliminar el rol {roleToDelete?.role_name}? Esta acción no se puede deshacer.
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
