"use client"

import { useState, useEffect } from "react"
import { Tag, X, Plus } from "lucide-react"
import { Tag as TagType } from "@/app/types"

interface TagManagerProps {
  citizenId: number
  tags: TagType[]
  onTagsChange: (tags: TagType[]) => void
}

export default function TagManager({ citizenId, tags, onTagsChange }: TagManagerProps) {
  const [allTags, setAllTags] = useState<TagType[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [newTagName, setNewTagName] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetchAllTags()
  }, [])

  const fetchAllTags = async () => {
    try {
      const res = await fetch("/api/tag")
      const data = await res.json()
      setAllTags(data)
    } catch (error) {
      console.error("Error fetching tags:", error)
    }
  }

  const handleAddTag = async (tag: TagType) => {
    if (tags.some(t => t.tag_id === tag.tag_id)) {
      setShowDropdown(false)
      return
    }

    try {
      const res = await fetch(`/api/citizen/${citizenId}/tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag_id: tag.tag_id })
      })

      if (res.ok) {
        const newTag = await res.json()
        onTagsChange([...tags, newTag])
      }
    } catch (error) {
      console.error("Error adding tag:", error)
    }

    setShowDropdown(false)
  }

  const handleRemoveTag = async (tagId: number) => {
    try {
      const res = await fetch(`/api/citizen/${citizenId}/tags?tag_id=${tagId}`, {
        method: "DELETE"
      })

      if (res.ok) {
        onTagsChange(tags.filter(t => t.tag_id !== tagId))
      }
    } catch (error) {
      console.error("Error removing tag:", error)
    }
  }

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return

    setIsLoading(true)
    try {
      const res = await fetch("/api/tag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag_name: newTagName.trim() })
      })

      if (res.ok) {
        const newTag = await res.json()
        setAllTags([...allTags, newTag])
        await handleAddTag(newTag)
        setNewTagName("")
      }
    } catch (error) {
      console.error("Error creating tag:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const availableTags = allTags.filter(
    tag => !tags.some(t => t.tag_id === tag.tag_id)
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        {tags.map(tag => (
          <span
            key={tag.tag_id}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm dark:bg-slate-800 dark:text-slate-200"
          >
            <Tag size={14} />
            {tag.tag_name}
            <button
              onClick={() => handleRemoveTag(tag.tag_id!)}
              className="ml-1 hover:text-red-600 dark:hover:text-red-400"
            >
              <X size={14} />
            </button>
          </span>
        ))}

        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-dashed border-slate-300 text-slate-600 text-sm hover:border-slate-400 dark:border-slate-600 dark:text-slate-400 dark:hover:border-slate-500"
          >
            <Plus size={14} />
            Agregar etiqueta
          </button>

          {showDropdown && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-10 dark:bg-slate-800 dark:border-slate-700">
              <div className="p-3 border-b border-slate-200 dark:border-slate-700">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateTag()}
                  placeholder="Crear nueva etiqueta..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded dark:bg-slate-900 dark:border-slate-600 dark:text-white"
                />
                {newTagName.trim() && (
                  <button
                    onClick={handleCreateTag}
                    disabled={isLoading}
                    className="mt-2 w-full px-3 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    {isLoading ? "Creando..." : `Crear "${newTagName}"`}
                  </button>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto">
                {availableTags.length === 0 ? (
                  <div className="p-3 text-sm text-slate-500 dark:text-slate-400">
                    No hay etiquetas disponibles
                  </div>
                ) : (
                  availableTags.map(tag => (
                    <button
                      key={tag.tag_id}
                      onClick={() => handleAddTag(tag)}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-white"
                    >
                      {tag.tag_name}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
