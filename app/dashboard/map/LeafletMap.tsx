"use client"

import { useEffect, useState } from "react"
import L from "leaflet"
import type { FeatureCollection } from "geojson"
import { GeoJSON, MapContainer, TileLayer, useMap } from "react-leaflet"

function FitGeoJson({ data }: { data: FeatureCollection }) {
  const map = useMap()

  useEffect(() => {
    const bounds = L.geoJSON(data).getBounds()
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20] })
  }, [data, map])

  return null
}

export default function LeafletMap() {
  const [data, setData] = useState<FeatureCollection | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadGeoJson() {
      try {
        const response = await fetch("/maps/san-diego.json", {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`No se pudo cargar el GeoJSON (${response.status})`)
        }

        const geoJson = (await response.json()) as FeatureCollection
        setData(geoJson)
      } catch (cause) {
        if (controller.signal.aborted) return
        console.error("Error cargando el mapa de San Diego:", cause)
        setError("No se pudo cargar el mapa. Verifica el archivo GeoJSON.")
      }
    }

    void loadGeoJson()
    return () => controller.abort()
  }, [])

  if (error) {
    return (
      <div
        role="alert"
        className="grid h-full place-items-center p-6 text-center text-red-700"
      >
        {error}
      </div>
    )
  }

  return (
    <MapContainer
      center={[10.270591, -67.961879]}
      zoom={11}
      scrollWheelZoom
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {data && (
        <>
          <GeoJSON
            data={data}
            style={{
              color: "#174a70",
              weight: 3,
              fillColor: "#4b91bd",
              fillOpacity: 0.2,
            }}
          />
          <FitGeoJson data={data} />
        </>
      )}
    </MapContainer>
  )
}