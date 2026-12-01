"use client"

import dynamic from "next/dynamic"

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[70vh] min-h-115 place-items-center text-slate-600">
      Cargando mapa…
    </div>
  ),
})

export default function MapView() {
  return (
    <div className="h-[70vh] min-h-115 max-h-190">
      <LeafletMap />
    </div>
  )
}