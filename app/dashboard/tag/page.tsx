'use client'

import { useCallback, useEffect, useState } from "react"
import { Plus, Trash2, Users, Loader2 } from "lucide-react"
import TagCitizenManager from "@/app/components/modals/TagCitizenManager"
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/app/components/ui"

type TagType = {
  tag_id: number
  tag_name: string
  created_at?: string
}

export default function TagPage() {
  const [tags, setTags] = useState<TagType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [newTagName, setNewTagName] = useState("")
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<TagType | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [citizenModalTag, setCitizenModalTag] = useState<TagType | null>(null)

  const fetchTags = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch("/api/tag")
      const data: TagType[] = await res.json()
      setTags(data)
    } catch (error) {
      console.error("Error loading tags", error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetchTags() }, [fetchTags])

  const handleCreateTag = async () => {
    const name = newTagName.trim()
    if (!name) {
      setError("El nombre es obligatorio")
      return
    }
    try {
      setCreating(true)
      setError(null)
      const res = await fetch("/api/tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag_name: name })
      })
      if (res.ok) {
        const newTag = await res.json()
        setTags(prev => [...prev, newTag])
        setNewTagName("")
        setSuccessMessage("Etiqueta creada exitosamente")
        setTimeout(() => setSuccessMessage(null), 3000)
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body.error || "Error al crear etiqueta")
      }
    } catch {
      setError("Error al crear etiqueta")
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteTag = async () => {
    if (!confirmDelete?.tag_id) return
    try {
      setDeleting(true)
      const res = await fetch(`/api/tag/${confirmDelete.tag_id}`, { method: "DELETE" })
      if (res.ok) {
        setTags(prev => prev.filter(t => t.tag_id !== confirmDelete.tag_id))
        setSuccessMessage("Etiqueta eliminada")
        setTimeout(() => setSuccessMessage(null), 3000)
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body.error || "Error al eliminar etiqueta")
      }
    } catch {
      setError("Error al eliminar etiqueta")
    } finally {
      setDeleting(false)
      setConfirmDelete(null)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <Card className="border-0 from-blue-50 via-white to-blue-50 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-2xl">Gestión de Etiquetas</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-300">Administra etiquetas para clasificar ciudadanos</p>
            </div>
          </CardHeader>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Crear nueva etiqueta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="tagName">Nombre de la etiqueta</Label>
                <Input
                  id="tagName"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateTag()}
                  placeholder="Ej. Embarazada, Futbolista, Tiene hijos..."
                />
              </div>
              <Button
                type="button"
                onClick={handleCreateTag}
                disabled={creating || !newTagName.trim()}
              >
                {creating ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                Crear etiqueta
              </Button>
            </div>
            {error && (
              <p className="mt-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/30 p-3 rounded-lg">{error}</p>
            )}
            {successMessage && (
              <p className="mt-3 text-sm text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 p-3 rounded-lg">{successMessage}</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Etiquetas existentes ({tags.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 size={24} className="animate-spin text-slate-400" />
              </div>
            ) : tags.length === 0 ? (
              <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                No hay etiquetas creadas. Crea una arriba para comenzar.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {tags.map((tag) => (
                  <div
                    key={tag.tag_id}
                    className="group relative flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200 text-base px-3 py-1.5">
                        {tag.tag_name}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => setCitizenModalTag(tag)}
                        title="Gestionar ciudadanos"
                        className="rounded-lg p-2 text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-900/30"
                      >
                        <Users size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(tag)}
                        title="Eliminar etiqueta"
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {citizenModalTag && (
        <TagCitizenManager
          tagId={citizenModalTag.tag_id}
          tagName={citizenModalTag.tag_name}
          onClose={() => setCitizenModalTag(null)}
          onSaved={() => setSuccessMessage("Ciudadanos actualizados")}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-xl shadow-2xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Confirmar eliminación</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              ¿Seguro que deseas eliminar la etiqueta <strong>{confirmDelete.tag_name}</strong>? 
              Esto quitará la etiqueta de todos los ciudadanos que la tengan asignada.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteTag}
                disabled={deleting}
                className="px-4 py-2 rounded-md bg-red-500 text-white font-semibold hover:bg-red-600 disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {deleting ? <><Loader2 size={14} className="animate-spin" /> Eliminando...</> : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
