"use client"

import { PetType } from "@/app/types"

interface PetDetailsProps {
  data: PetType | null
}

export default function PetDetails({ data }: PetDetailsProps) {
  if (!data) return <p className="text-slate-600 dark:text-slate-300">Sin datos para mostrar.</p>

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Nombre</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.name}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Especie</p>
          <p className="text-lg font-semibold text-slate-800 dark:text-white">{data.species}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Raza</p>
          <p className="text-slate-800 dark:text-white">{data.breed || ""}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Sexo</p>
          <p className="text-slate-800 dark:text-white">{data.sex || ""}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Vacunación</p>
          <p className="text-slate-800 dark:text-white">{data.vaccination_status || ""}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Estado</p>
          <p className="text-slate-800 dark:text-white">{data.status || ""}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">¿Extraviado?</p>
          <p className="text-slate-800 dark:text-white">{data.is_missing ? "Sí" : "No"}</p>
        </div>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Propietario</p>
        <p className="text-slate-800 dark:text-white">{data.owner || ""}</p>
      </div>
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Descripción</p>
        <p className="text-slate-800 dark:text-white whitespace-pre-wrap">{data.description || ""}</p>
      </div>
    </div>
  )
}
