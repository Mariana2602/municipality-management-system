"use client"

import { useEffect, useRef, useState } from "react"
import { Search, X } from "lucide-react"

type Promoter = { promoter_id: number; name: string }

type Props = {
  value: Promoter | null
  onChange: (promoter: Promoter | null) => void
}

export default function PromoterSelector({ value, onChange }: Props) {
  const [search, setSearch] = useState("")
  const [promoters, setPromoters] = useState<Promoter[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const fetchPromoters = async () => {
    try {
      const res = await fetch("/api/promoter")
      if (res.ok) setPromoters(await res.json())
    } catch {}
  }

  useEffect(() => { fetchPromoters() }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const filtered = promoters.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleClear = () => {
    onChange(null)
    setSearch("")
  }

  return (
    <div ref={containerRef} className="relative w-full">
      {value ? (
        <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800">
          <span className="text-slate-700 dark:text-slate-200">{value.name}</span>
          <button type="button" onClick={handleClear} className="ml-2 text-slate-400 hover:text-red-500">
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800">
            <Search size={14} className="mr-2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setIsOpen(true) }}
              onFocus={() => setIsOpen(true)}
              placeholder="Buscar promotor..."
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
            />
          </div>
          {isOpen && (
            <div className="absolute z-50 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
              {filtered.length === 0 ? (
                <div className="p-3 text-center text-sm text-slate-400">
                  {search ? "Sin resultados" : "No hay promotores registrados"}
                </div>
              ) : (
                <ul className="max-h-48 overflow-y-auto py-1">
                  {filtered.map((p) => (
                    <li key={p.promoter_id}>
                      <button
                        type="button"
                        onClick={() => { onChange(p); setSearch(""); setIsOpen(false) }}
                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        {p.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
