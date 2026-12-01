"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Eye, PenLine, Plus, Search, Trash2, X } from "lucide-react"
import DataModal from "@/app/components/modals/DataModal"
import WarningModal from "@/app/components/modals/WarningModal"
import PetForm from "@/app/components/forms/PetForm"
import PetDetails from "@/app/components/details/PetDetails"
import { PetType } from "@/app/types"

export default function PetPage() {
    const [pets, setPets] = useState<PetType[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [speciesFilter, setSpeciesFilter] = useState("")
    const [missingFilter, setMissingFilter] = useState<"" | "true" | "false">("")
    const [isLoading, setIsLoading] = useState(true)
    const [modalMode, setModalMode] = useState<"create" | "edit" | "view" | null>(null)
    const [selectedPet, setSelectedPet] = useState<PetType | null>(null)
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
    const [petToDelete, setPetToDelete] = useState<PetType | null>(null)
    const [successModal, setSuccessModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
    const [warningModal, setWarningModal] = useState<{ open: boolean; message: string }>({ open: false, message: "" })
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const fetchPets = useCallback(async () => {
        try {
            setIsLoading(true)
            const params = new URLSearchParams()
            if (searchTerm) params.set("name", searchTerm)
            if (speciesFilter) params.set("species", speciesFilter)
            if (missingFilter) params.set("is_missing", missingFilter)

            const qs = params.toString()
            const res = await fetch(qs ? `/api/pet?${qs}` : "/api/pet")
            const data: Array<Record<string, unknown>> = await res.json()

            const normalized: PetType[] = data.map((p) => {
                const pp = p as unknown as PetType & { owner?: string }
                return {
                    ...pp,
                    owner: pp.owner,
                }
            })

            setPets(normalized)
        } catch (error) {
            console.error("Error loading pets", error)
        } finally {
            setIsLoading(false)
        }
    }, [searchTerm, speciesFilter, missingFilter])

    useEffect(() => { fetchPets() }, [fetchPets])

    const handleCreate = () => { setSelectedPet(null); setModalMode("create") }
    const handleView = (p: PetType) => { setSelectedPet(p); setModalMode("view") }
    const handleEdit = (p: PetType) => { setSelectedPet(p); setModalMode("edit") }
    const handleClose = () => { setModalMode(null); setSelectedPet(null) }

    const handleSavePet = async (formData: PetType) => {
        try {
            const isEditing = modalMode === "edit"
            const targetId = isEditing ? (selectedPet?.pet_id ?? formData.pet_id) : undefined
            const url = isEditing ? `/api/pet/${targetId}` : "/api/pet"
            const method = isEditing ? "PATCH" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            })

            if (res.ok) {
                await fetchPets()
                handleClose()
                setSuccessModal({ open: true, message: isEditing ? "Mascota actualizada" : "Mascota creada" })
            } else {
                console.error("Error en la respuesta del servidor")
            }
        } catch (error) {
            console.error("Error al guardar mascota", error)
        }
    }

    const handleDeleteClick = (p: PetType) => { setPetToDelete(p); setConfirmDeleteOpen(true) }
    const handleConfirmDelete = async () => {
        if (!petToDelete?.pet_id) return
        try {
            const res = await fetch(`/api/pet/${petToDelete.pet_id}`, { method: "DELETE" })
            if (res.ok) {
                await fetchPets()
                setSuccessModal({ open: true, message: "Mascota eliminada" })
            } else {
                setWarningModal({ open: true, message: "No se puede eliminar porque la mascota está asociada a otros datos." })
            }
        } catch {
            setWarningModal({ open: true, message: "No se puede eliminar porque la mascota está asociada a otros datos." })
        } finally {
            setConfirmDeleteOpen(false)
            setPetToDelete(null)
        }
    }
    const handleCancelDelete = () => { setConfirmDeleteOpen(false); setPetToDelete(null) }
    const closeSuccessModal = () => setSuccessModal({ open: false, message: "" })
    const closeWarningModal = () => setWarningModal({ open: false, message: "" })

    const handleBulkUploadClick = () => {
        fileInputRef.current?.click()
    }

    const handleBulkUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await fetch('/api/pet/bulk', { method: 'POST', body: formData })
            if (res.ok) {
                await fetchPets()
                setSuccessModal({ open: true, message: 'Carga masiva realizada exitosamente' })
            } else {
                const data = await res.json().catch(() => ({ error: 'Error desconocido' }))
                setWarningModal({ open: true, message: data?.error || 'Error al procesar la carga masiva' })
            }
        } catch (err) {
            setWarningModal({ open: true, message: 'Error al subir el archivo' })
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    return (
        <>
            <div className="bg-blue-100 dark:bg-slate-900 p-8 mb-4 rounded-xl overflow-x-scroll">
                <h2 className="dark:text-white font-bold text-3xl mb-4">Gestión de Mascotas</h2>
                <hr className="text-slate-400 my-5 dark:text-slate-800" />

                <div className="flex flex-col lg:flex-row gap-4 mb-4">
                    <form className="w-full lg:flex-1 lg:justify-start flex gap-2 items-center" onSubmit={(e) => { e.preventDefault(); fetchPets() }}>
                        <label htmlFor="search" className="sr-only">Buscar</label>
                        <div className="relative w-full md:max-w-md">
                            <div className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none">
                                <Search className="text-gray-300" />
                            </div>
                            <input
                                type="search"
                                id="search"
                                className="w-full pe-28 bg-white block p-3 ps-9 border border-default-medium dark:bg-slate-900 dark:text-white text-heading text-sm rounded-base focus:ring-brand focus:border-brand shadow-xs placeholder:text-body"
                                placeholder="Buscar por nombre"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button type="submit" className="absolute bg-blue-300 text-slate-900 dark:bg-blue-900 dark:text-white end-1.5 bottom-1.5 font-bold leading-5 rounded text-xs px-3 py-1.5 box-border border border-transparent hover:bg-blue-400 dark:hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800">Search</button>
                        </div>
                        <select
                            className="p-2 text-sm rounded-md border dark:bg-slate-800 dark:text-white bg-white"
                            value={missingFilter}
                            onChange={(e) => setMissingFilter(e.target.value as "" | "true" | "false")}
                        >
                            <option value="">Todos</option>
                            <option value="true">Extraviado</option>
                            <option value="false">No extraviado</option>
                        </select>
                    </form>

                    <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                        <button type="button" onClick={handleBulkUploadClick} className="text-slate-900 bg-amber-300 dark:bg-amber-900 dark:text-white box-border border border-transparent hover:bg-amber-400 dark:hover:bg-amber-800 focus:ring-4 focus:ring-amber-300 dark:focus:ring-amber-800 shadow-xs font-bold leading-5 rounded-base text-sm px-4 py-2.5 focus:outline-none">
                            Carga masiva
                        </button>
                        <button type="button" onClick={handleCreate} className="text-slate-900 bg-blue-300 dark:bg-blue-900 dark:text-white box-border border border-transparent hover:bg-blue-400 dark:hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800 shadow-xs font-bold leading-5 rounded-base text-sm px-4 py-2.5 focus:outline-none">
                            <Plus className="inline mr-2" />Nueva mascota
                        </button>
                    </div>
                    <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleBulkUploadChange} />
                </div>

                {(searchTerm || speciesFilter || missingFilter) && (
                    <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                        {searchTerm && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs flex items-center gap-1">
                                Nombre: {searchTerm}
                                <X size={12} className="cursor-pointer" onClick={() => setSearchTerm("")} />
                            </span>
                        )}
                        {speciesFilter && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs flex items-center gap-1">
                                Especie: {speciesFilter}
                                <X size={12} className="cursor-pointer" onClick={() => setSpeciesFilter("")} />
                            </span>
                        )}
                        {missingFilter && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs flex items-center gap-1">
                                Estado: {missingFilter === "true" ? "Extraviado" : "No extraviado"}
                                <X size={12} className="cursor-pointer" onClick={() => setMissingFilter("")} />
                            </span>
                        )}
                    </div>
                )}

                <table className="w-full text-sm text-left rtl:text-right text-body mt-7">
                    <thead className="text-body bg-blue-300 border-b rounded-base border-default dark:bg-slate-800 dark:text-white font-bold text-base">
                        <tr>
                            <th scope="col" className="px-6 py-3">Nombre</th>
                            <th scope="col" className="px-6 py-3">Especie</th>
                            <th scope="col" className="px-6 py-3">Estado</th>
                            <th scope="col" className="px-6 py-3">Propietario</th>
                            <th scope="col" className="px-6 py-3">Opciones</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-950">
                        {isLoading ? (
                            <tr>
                                <td colSpan={5} className="text-center py-10 dark:text-white">Cargando mascotas...</td>
                            </tr>
                        ) : pets.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="text-center py-10 dark:text-white">No se encontraron registros.</td>
                            </tr>
                        ) : (
                            pets.map((p) => (
                                <tr key={p.pet_id ?? p.name} className="border-b border-default dark:bg-slate-800 dark:text-white">
                                    <td className="px-6 py-4 font-medium text-heading whitespace-nowrap dark:text-white">{p.name}</td>
                                    <td className="px-6 py-4">{p.species}</td>
                                    <td className="px-6 py-4">{p.status || ""}</td>
                                    <td className="px-6 py-4">{p.owner || ""}</td>
                                    <td className="px-6 py-4 flex gap-2">
                                        <button onClick={() => handleView(p)} title="Ver detalles">
                                            <Eye className="text-green-500 hover:scale-110 transition-transform" />
                                        </button>
                                        <button onClick={() => handleEdit(p)} title="Editar">
                                            <PenLine className="text-amber-300 hover:scale-110 transition-transform" />
                                        </button>
                                        <button title="Eliminar" onClick={() => handleDeleteClick(p)}>
                                            <Trash2 className="text-red-500 hover:scale-110 transition-transform" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <DataModal
                isOpen={modalMode !== null}
                onClose={handleClose}
                title={
                    modalMode === "view" ? "Detalles de la Mascota" :
                    modalMode === "edit" ? "Editar Mascota" :
                    "Registrar Mascota"
                }
            >
                {modalMode === "view" ? (
                    <PetDetails data={selectedPet} />
                ) : (
                    <PetForm initialData={selectedPet} onSubmit={handleSavePet} />
                )}
            </DataModal>

            {confirmDeleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">¿Seguro que deseas eliminar la mascota {petToDelete?.name}? Esta acción no se puede deshacer.</p>
                        <div className="flex justify-end gap-3">
                            <button onClick={handleCancelDelete} className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white">Cancelar</button>
                            <button onClick={handleConfirmDelete} className="px-4 py-2 rounded-md bg-red-500 text-white font-semibold hover:bg-red-600">Eliminar</button>
                        </div>
                    </div>
                </div>
            )}

            {successModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800 text-center">
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Operación exitosa</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{successModal.message}</p>
                        <button onClick={closeSuccessModal} className="px-4 py-2 rounded-md bg-blue-500 text-white font-semibold hover:bg-blue-600">Aceptar</button>
                    </div>
                </div>
            )}

            <WarningModal
                isOpen={warningModal.open}
                message={warningModal.message}
                onClose={closeWarningModal}
            />
        </>
    )
}