import MapView from "./MapView"

export default function MapaPage() {
  return (
    <section className="space-y-5">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">
          Cartografía municipal
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-100">
          Mapa de San Diego
        </h1>
        <p className="mt-2 text-slate-200">
          Límite geográfico del municipio, estado Carabobo.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <MapView />
      </div>
    </section>
  )
}