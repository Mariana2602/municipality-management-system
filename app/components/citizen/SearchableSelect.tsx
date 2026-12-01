"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, X } from "lucide-react"

type Props = {
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
  label?: string
}

export default function SearchableSelect({ value, onChange, options, placeholder = "Seleccionar...", label }: Props) {
  const [search, setSearch] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const filtered = options.filter(o =>
    o.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const handleSelect = (v: string) => {
    onChange(v)
    setSearch("")
    setIsOpen(false)
  }

  const handleClear = () => {
    onChange("")
    setSearch("")
  }

  const displayValue = value || (isOpen ? search : "")

  return (
    <div ref={containerRef} className="relative w-full">
      {label && <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">{label}</label>}
      <div className="relative">
        <input
          type="text"
          value={isOpen ? search : displayValue}
          onChange={(e) => { setSearch(e.target.value); setIsOpen(true) }}
          onFocus={() => { setSearch(""); setIsOpen(true) }}
          placeholder={placeholder}
          className="w-full p-3 pr-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {value && !isOpen && (
            <button type="button" onClick={handleClear} className="text-slate-400 hover:text-red-500 p-0.5">
              <X size={14} />
            </button>
          )}
          <button type="button" onClick={() => { setSearch(""); setIsOpen(!isOpen) }} className="text-slate-400 p-0.5">
            <ChevronDown size={14} />
          </button>
        </div>
      </div>
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 max-h-52 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-3">
              <p className="text-sm text-slate-400 text-center">
                Sin coincidencias
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => { onChange(search); setSearch(""); setIsOpen(false) }}
                  className="mt-1 w-full text-center text-xs text-sky-600 hover:text-sky-700"
                >
                  Usar &quot;{search}&quot;
                </button>
              )}
            </div>
          ) : (
            <ul className="py-1">
              {filtered.map((opt) => (
                <li key={opt}>
                  <button
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 ${
                      opt === value ? "bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-300 font-medium" : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {opt}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
