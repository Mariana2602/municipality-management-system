"use client"

import { useCallback, useEffect, useState } from "react"
import { ChevronDown, ChevronRight, FoldVertical, MapPin, PenLine, Plus, Search, Trash2 } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/app/components/ui"

type CommunityC = { community_id: number; community_number: string; short_name: string; full_name: string | null; google_maps_link: string | null; sector_id: number }
type SectorS = { sector_id: number; name: string; _count?: { communities: number } }
type DiscoveredUrb = { name: string; count: number; community_id: number | null; google_maps_link: string | null }
type SectorDisc = { sector_id: number; sector_name: string; urbanizaciones: DiscoveredUrb[] }
type Group = { group_id: number; canonical_name: string; variants: { variant_id: number; variant_name: string }[] }

export default function CommunityPage() {
  const [sectors, setSectors] = useState<SectorS[]>([]); const [communities, setCommunities] = useState<CommunityC[]>([])
  const [discovered, setDiscovered] = useState<SectorDisc[]>([]); const [groups, setGroups] = useState<Group[]>([])
  const [isLoading, setIsLoading] = useState(true); const [searchTerm, setSearchTerm] = useState("")
  const [expandedSectors, setExpandedSectors] = useState<Set<number>>(new Set()); const [showDisc, setShowDisc] = useState<Set<number>>(new Set())
  const [selected, setSelected] = useState<Map<number, Set<string>>>(new Map())
  const [selectedReg, setSelectedReg] = useState<Map<number, Set<number>>>(new Map())
  const [unifySectorId, setUnifySectorId] = useState<number | null>(null); const [unifyCanonical, setUnifyCanonical] = useState("")
  const [unifyMode, setUnifyMode] = useState<"disc" | "reg">("disc")
  const [mergeTargetId, setMergeTargetId] = useState<number | string>("new")
  const [newSectorName, setNewSectorName] = useState(""); const [showNewSector, setShowNewSector] = useState(false)
  const [editingSectorId, setEditingSectorId] = useState<number | null>(null); const [editSectorName, setEditSectorName] = useState("")
  const [showNewUrb, setShowNewUrb] = useState<number | null>(null)
  const [newUrbData, setNewUrbData] = useState({ community_number: "", full_name: "", google_maps_link: "" })
  const [editingUrbId, setEditingUrbId] = useState<number | null>(null)
  const [editUrbData, setEditUrbData] = useState({ community_number: "", full_name: "", google_maps_link: "" })

  const fetchAll = useCallback(async () => {
    try { setIsLoading(true); const [sRes, cRes, dRes, gRes] = await Promise.all([fetch("/api/sector"), fetch("/api/community"), fetch("/api/citizen/sector-urbanizaciones"), fetch("/api/urbanizacion-group")]); if (sRes.ok) setSectors(await sRes.json()); if (cRes.ok) setCommunities(await cRes.json()); if (dRes.ok) setDiscovered(await dRes.json()); if (gRes.ok) setGroups(await gRes.json()) } catch {} finally { setIsLoading(false) }
  }, [])
  useEffect(() => { fetchAll() }, [fetchAll])

  const variantNames = new Set(groups.flatMap(g => g.variants.map(v => v.variant_name)))
  const canonicalNames = new Set(groups.map(g => g.canonical_name))
  const toggleExpand = (id: number) => setExpandedSectors(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleSelect = (sectorId: number, name: string) => { setSelected(prev => { const n = new Map(prev); const s = new Set(n.get(sectorId) ?? []); if (s.has(name)) s.delete(name); else s.add(name); if (s.size === 0) n.delete(sectorId); else n.set(sectorId, s); return n }) }
  const toggleSelectReg = (sectorId: number, communityId: number) => { setSelectedReg(prev => { const n = new Map(prev); const s = new Set(n.get(sectorId) ?? []); if (s.has(communityId)) s.delete(communityId); else s.add(communityId); if (s.size === 0) n.delete(sectorId); else n.set(sectorId, s); return n }) }
  const selectedCount = (sid: number) => selected.get(sid)?.size ?? 0
  const selectedRegCount = (sid: number) => selectedReg.get(sid)?.size ?? 0
  const openUnify = (sectorId: number) => { const s = selected.get(sectorId); if (!s || s.size < 1) return; const ds = discovered.find(d => d.sector_id === sectorId); if (ds) { const items = ds.urbanizaciones.filter(u => s.has(u.name)); setUnifyCanonical(items[0]?.name || "") }; setMergeTargetId("new"); setUnifyMode("disc"); setUnifySectorId(sectorId) }
  const openUnifyReg = (sectorId: number) => { const s = selectedReg.get(sectorId); if (!s || s.size < 2) return; const urbs = getUrbs(sectorId); const names = urbs.filter(u => s.has(u.community_id!)).map(u => u.full_name || u.short_name); setUnifyCanonical(names[0] || ""); setMergeTargetId("new"); setUnifyMode("reg"); setUnifySectorId(sectorId) }

  const getNextCommunityNumber = async (sectorId: number): Promise<string> => {
    try {
      const res = await fetch(`/api/community?sector_id=${sectorId}`)
      if (!res.ok) return "01"
      const coms: CommunityC[] = await res.json()
      const nums = coms.map(c => parseInt(c.community_number)).filter(n => !isNaN(n))
      const max = nums.length > 0 ? Math.max(...nums) : 0
      return String(max + 1).padStart(2, "0")
    } catch { return "01" }
  }

  const handleUnify = async () => {
    if (!unifySectorId) return

    if (unifyMode === "reg") {
      // Unificar urbanizaciones registradas
      const s = selectedReg.get(unifySectorId); if (!s || s.size < 2) return
      const urbs = getUrbs(unifySectorId).filter(u => s.has(u.community_id!))
      const canonical = urbs[0]; const others = urbs.slice(1)
      const canonicalName = canonical.full_name || canonical.short_name

      // Crear o buscar grupo
      let groupId: number | undefined
      let gRes = await fetch("/api/urbanizacion-group", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ canonical_name: canonicalName }) })
      if (gRes.ok) { groupId = (await gRes.json()).group_id } else {
        const existing = groups.find(g => g.canonical_name === canonicalName)
        if (existing) groupId = existing.group_id
      }
      if (!groupId) return

      // Agregar las otras como variantes
      for (const u of others) {
        const name = u.full_name || u.short_name
        await fetch("/api/urbanizacion-variant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variant_name: name, group_id: groupId }) })
        // Eliminar la community que ya es variante
        await fetch(`/api/community/${u.community_id}`, { method: "DELETE" })
      }

      setSelectedReg(prev => { const n = new Map(prev); n.delete(unifySectorId); return n })
    } else {
      const s = selected.get(unifySectorId); if (!s || s.size < 1) return

      if (mergeTargetId === "new") {
        if (!unifyCanonical.trim()) return
        let groupId: number | undefined
        const gRes = await fetch("/api/urbanizacion-group", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ canonical_name: unifyCanonical.trim() }) })
        if (gRes.ok) {
          groupId = (await gRes.json()).group_id
        } else {
          const existing = groups.find(g => g.canonical_name === unifyCanonical.trim())
          if (existing) groupId = existing.group_id
        }
        if (!groupId) return
        const nextNum = await getNextCommunityNumber(unifySectorId)
        for (const name of s) await fetch("/api/urbanizacion-variant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variant_name: name, group_id: groupId }) })
        const sector = sectors.find(x => x.sector_id === unifySectorId)
        const ds = discovered.find(d => d.sector_id === unifySectorId)
        const first = ds?.urbanizaciones.find(u => s.has(u.name))
        await fetch("/api/community", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ community_number: nextNum, short_name: sector?.name || unifyCanonical.trim(), full_name: unifyCanonical.trim(), google_maps_link: first?.google_maps_link || undefined, sector_id: unifySectorId }) })
      } else {
        const targetId = Number(mergeTargetId)
        const target = communities.find(c => c.community_id === targetId)
        if (!target) return
        const targetName = target.full_name || target.short_name
        let gRes = await fetch("/api/urbanizacion-group", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ canonical_name: targetName }) })
        if (!gRes.ok) { const existing = groups.find(g => g.canonical_name === targetName); if (!existing) return; for (const name of s) await fetch("/api/urbanizacion-variant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variant_name: name, group_id: existing.group_id }) }) }
        else { const group = await gRes.json(); for (const name of s) await fetch("/api/urbanizacion-variant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variant_name: name, group_id: group.group_id }) }) }
      }
      setSelected(prev => { const n = new Map(prev); n.delete(unifySectorId); return n })
    }

    setUnifySectorId(null); setUnifyCanonical(""); setMergeTargetId("new"); setUnifyMode("disc"); await fetchAll()
  }

  const handleCreateSector = async () => { if (!newSectorName.trim()) return; await fetch("/api/sector", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newSectorName.trim() }) }); setNewSectorName(""); setShowNewSector(false); await fetchAll() }
  const handleUpdateSector = async (id: number) => { if (!editSectorName.trim()) return; await fetch(`/api/sector/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editSectorName.trim() }) }); setEditingSectorId(null); setEditSectorName(""); await fetchAll() }
  const handleDeleteSector = async (id: number) => { if (!confirm("Eliminar sector?")) return; await fetch(`/api/sector/${id}`, { method: "DELETE" }); await fetchAll() }

  const handleCreateUrb = async (sid: number) => {
    if (!newUrbData.community_number.trim() || !newUrbData.full_name.trim()) return
    const sector = sectors.find(s => s.sector_id === sid)
    await fetch("/api/community", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ community_number: newUrbData.community_number.trim(), short_name: sector?.name || "Sector", full_name: newUrbData.full_name.trim(), google_maps_link: newUrbData.google_maps_link.trim() || undefined, sector_id: sid }) })
    setShowNewUrb(null); setNewUrbData({ community_number: "", full_name: "", google_maps_link: "" }); await fetchAll()
  }
  const handleUpdateUrb = async (id: number) => {
    if (!editUrbData.full_name.trim()) return
    const urb = communities.find(c => c.community_id === id)
    const oldName = urb?.full_name?.trim()
    const newName = editUrbData.full_name.trim()
    const sector = sectors.find(s => s.sector_id === urb?.sector_id)
    await fetch(`/api/community/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ community_number: editUrbData.community_number.trim(), short_name: sector?.name || "Sector", full_name: newName, google_maps_link: editUrbData.google_maps_link.trim() || undefined }) })
    // Sincronizar grupo si el nombre canonico cambio
    if (oldName && oldName !== newName) {
      const group = groups.find(g => g.canonical_name === oldName)
      if (group) {
        await fetch(`/api/urbanizacion-group/${group.group_id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ canonical_name: newName }) })
      }
    }
    setEditingUrbId(null); await fetchAll()
  }
  const handleDeleteUrb = async (id: number) => { if (!confirm("Eliminar urbanizacion?")) return; await fetch(`/api/community/${id}`, { method: "DELETE" }); await fetchAll() }
  const handleSeparateVariant = async (variantId: number) => { await fetch(`/api/urbanizacion-variant/${variantId}`, { method: "DELETE" }); await fetchAll() }

  const filteredComms = searchTerm ? communities.filter(c => (c.full_name || c.short_name).toLowerCase().includes(searchTerm.toLowerCase()) || c.community_number.includes(searchTerm)) : communities
  const getUrbs = (sid: number) => filteredComms.filter(c => c.sector_id === sid).sort((a, b) => (a.full_name || a.short_name).localeCompare(b.full_name || b.short_name))
  const getDisc = (sid: number) => (discovered.find(d => d.sector_id === sid)?.urbanizaciones ?? []).sort((a, b) => a.name.localeCompare(b.name))
  const totalSelected = Array.from(selected.values()).reduce((s, v) => s + v.size, 0) + Array.from(selectedReg.values()).reduce((s, v) => s + v.size, 0)

  return (
    <div className="space-y-6 flex-1 overflow-y-auto p-6">
      <Card className="border-0 bg-gradient-to-r from-blue-50 via-white to-blue-50 shadow-md dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div><CardTitle className="text-2xl">Gestion de Sectores</CardTitle><p className="text-sm text-slate-600 dark:text-slate-300">Administra sectores y sus urbanizaciones. Las urbanizaciones descubiertas salen de los datos de ciudadanos y se pueden unificar.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-100">{sectors.length} sectores</span>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-100">{communities.length} urbanizaciones</span>
            <span className="inline-flex items-center rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-100">{groups.length} grupos unificados</span>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" placeholder="Buscar urbanizacion..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-200" /></div>
          <div className="flex items-center gap-2">{totalSelected > 0 && <span className="text-xs text-sky-600 dark:text-sky-400 font-medium">{totalSelected} seleccionadas</span>}<Button onClick={() => setShowNewSector(true)}><Plus size={18} /> Nuevo sector</Button></div>
        </CardContent>
      </Card>

      {showNewSector && <Card className="border-0 shadow-sm"><CardContent className="flex gap-2 p-4"><input type="text" value={newSectorName} onChange={(e) => setNewSectorName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleCreateSector() }} placeholder="Nombre del sector (ej: Centro A)" className="flex-1 rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" autoFocus /><Button onClick={handleCreateSector} className="bg-sky-600 hover:bg-sky-700">Crear sector</Button><Button onClick={() => { setShowNewSector(false); setNewSectorName("") }} className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-white">Cancelar</Button></CardContent></Card>}

      {isLoading ? <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div> : (
        <div className="space-y-3">
          {sectors.map(sector => {
            const urbs = getUrbs(sector.sector_id!); const disc = getDisc(sector.sector_id!); const isExp = expandedSectors.has(sector.sector_id!)
            const count = selectedCount(sector.sector_id!); const isDisc = showDisc.has(sector.sector_id!)
            const regNames = new Set(urbs.map(u => (u.full_name || u.short_name).toLowerCase()))
            const fDisc = disc.filter(u => { const k = u.name.toLowerCase(); return !regNames.has(k) && !canonicalNames.has(u.name) && !variantNames.has(u.name) })

            return (
              <Card key={sector.sector_id} className="border-0 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" onClick={() => toggleExpand(sector.sector_id!)}>
                  <div className="flex items-center gap-3">{isExp ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-slate-400" />}
                    {editingSectorId === sector.sector_id
                      ? <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}><input type="text" value={editSectorName} onChange={(e) => setEditSectorName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleUpdateSector(sector.sector_id!) }} placeholder="Nuevo nombre del sector" className="rounded border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" autoFocus /><button onClick={() => handleUpdateSector(sector.sector_id!)} className="text-xs text-sky-600 font-medium">Guardar</button><button onClick={() => { setEditingSectorId(null); setEditSectorName("") }} className="text-xs text-slate-400">Cancelar</button></div>
                      : <div><h3 className="font-semibold text-slate-900 dark:text-white">{sector.name}</h3><p className="text-xs text-slate-400">{urbs.length} registradas &middot; {fDisc.length} descubiertas</p></div>}
                  </div>
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button onClick={() => { setEditingSectorId(sector.sector_id!); setEditSectorName(sector.name) }} className="rounded p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-700"><PenLine size={14} /></button>
                    <button onClick={() => handleDeleteSector(sector.sector_id!)} className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-700"><Trash2 size={14} /></button>
                    <Button onClick={(e) => { e.stopPropagation(); setShowNewUrb(sector.sector_id!); setExpandedSectors(prev => new Set([...prev, sector.sector_id!])); setNewUrbData({ community_number: "", full_name: "", google_maps_link: "" }) }} className="ml-2 bg-emerald-600 hover:bg-emerald-700 text-xs h-8"><Plus size={14} /> Urbanizacion</Button>
                  </div>
                </div>

                {isExp && <div className="border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">

                  {/* FORM: Nueva urbanizacion */}
                  {showNewUrb === sector.sector_id && <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
                    <div><label className="text-xs text-slate-500 mb-0.5 block">Numero de urbanizacion</label><input type="text" placeholder="ej: 01" value={newUrbData.community_number} onChange={(e) => setNewUrbData(p => ({ ...p, community_number: e.target.value }))} className="w-full rounded border px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                    <div><label className="text-xs text-slate-500 mb-0.5 block">Nombre de la urbanizacion</label><input type="text" placeholder="ej: Urb. El Rosal" value={newUrbData.full_name} onChange={(e) => setNewUrbData(p => ({ ...p, full_name: e.target.value }))} className="w-full rounded border px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                    <div><label className="text-xs text-slate-500 mb-0.5 block">Link Google Maps (opcional)</label><input type="url" placeholder="https://maps.google.com/..." value={newUrbData.google_maps_link} onChange={(e) => setNewUrbData(p => ({ ...p, google_maps_link: e.target.value }))} className="w-full rounded border px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                    <div className="sm:col-span-3 flex gap-2 mt-1"><Button onClick={() => handleCreateUrb(sector.sector_id!)} className="bg-sky-600 hover:bg-sky-700 text-xs">Crear urbanizacion</Button><Button onClick={() => { setShowNewUrb(null); setNewUrbData({ community_number: "", full_name: "", google_maps_link: "" }) }} className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-white text-xs">Cancelar</Button></div>
                  </div>}

                  {/* LISTA: Urbanizaciones registradas */}
                  <div className="px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Urbanizaciones registradas ({urbs.length})</span>
                      {(() => { const rc = selectedRegCount(sector.sector_id!); return rc >= 2 ? <Button onClick={() => openUnifyReg(sector.sector_id!)} className="bg-emerald-600 hover:bg-emerald-700 text-xs"><FoldVertical size={14} className="mr-1" /> Unificar {rc} registradas</Button> : null })()}
                    </div>
                    {urbs.length === 0 ? <p className="text-sm text-slate-400 text-center py-1">Sin urbanizaciones registradas en este sector</p> : urbs.map(urb => (
                      <div key={urb.community_id} className="rounded-lg border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2">
                        {editingUrbId === urb.community_id ? (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div><label className="text-xs text-slate-500 block mb-0.5">Numero</label><input type="text" value={editUrbData.community_number} onChange={e => setEditUrbData(p => ({ ...p, community_number: e.target.value }))} className="w-full rounded border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                            <div><label className="text-xs text-slate-500 block mb-0.5">Nombre</label><input type="text" value={editUrbData.full_name} onChange={e => setEditUrbData(p => ({ ...p, full_name: e.target.value }))} className="w-full rounded border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                            <div><label className="text-xs text-slate-500 block mb-0.5">Google Maps</label><input type="url" value={editUrbData.google_maps_link} onChange={e => setEditUrbData(p => ({ ...p, google_maps_link: e.target.value }))} className="w-full rounded border px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" /></div>
                            <div className="sm:col-span-3 flex gap-2"><button onClick={() => handleUpdateUrb(urb.community_id!)} className="text-xs text-sky-600 font-medium">Guardar</button><button onClick={() => setEditingUrbId(null)} className="text-xs text-slate-400">Cancelar</button></div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <input type="checkbox" checked={selectedReg.get(sector.sector_id!)?.has(urb.community_id!) ?? false} onChange={() => toggleSelectReg(sector.sector_id!, urb.community_id!)} className="rounded shrink-0" onClick={e => e.stopPropagation()} />
                              <span className="font-medium text-slate-800 dark:text-white text-sm shrink-0">N{'\u00B0'} {urb.community_number}</span>
                              <span className="text-sm text-slate-600 dark:text-slate-300 truncate">{urb.full_name || urb.short_name}</span>
                              <span className="text-xs text-slate-400 shrink-0">
                                {(() => { const d = disc.find(dd => dd.name === (urb.full_name || urb.short_name)); return d ? `${d.count} hab.` : null })()}
                              </span>
                              {urb.google_maps_link && <a href={urb.google_maps_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-xs text-sky-600 hover:text-sky-700 shrink-0"><MapPin size={12} /> Maps</a>}
                            </div>
                            <div className="flex gap-1 ml-2 shrink-0">
                              <button onClick={() => { setEditingUrbId(urb.community_id!); setEditUrbData({ community_number: urb.community_number, full_name: urb.full_name || "", google_maps_link: urb.google_maps_link || "" }) }} className="p-1 text-slate-400 hover:text-sky-600"><PenLine size={14} /></button>
                              <button onClick={() => handleDeleteUrb(urb.community_id!)} className="p-1 text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
                            </div>
                          </div>
                        )}
                        {(() => { const g = groups.find(gr => gr.canonical_name === (urb.full_name || urb.short_name)); return g && g.variants.length > 0 ? (
                          <div className="ml-7 mt-1 flex flex-wrap gap-1">
                            {g.variants.map(v => (
                              <span key={v.variant_id} className="inline-flex items-center gap-1 rounded-full bg-violet-50 dark:bg-violet-900/20 px-2 py-0.5 text-xs text-violet-700 dark:text-violet-300">
                                {v.variant_name}
                                <button onClick={() => handleSeparateVariant(v.variant_id)} className="hover:text-red-500 ml-0.5">&times;</button>
                              </span>
                            ))}
                          </div>
                        ) : null })()}
                      </div>
                    ))}
                  </div>

                  {/* LISTA: Otras encontradas */}
                  {fDisc.length > 0 && <div className="border-t border-slate-200 dark:border-slate-700">
                    <button onClick={() => setShowDisc(prev => { const n = new Set(prev); if (n.has(sector.sector_id!)) n.delete(sector.sector_id!); else n.add(sector.sector_id!); return n })}
                      className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-slate-500 hover:bg-slate-100/50 dark:hover:bg-slate-700/20 transition-colors">
                      <span className="flex items-center gap-2">
                        {isDisc ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        <span><span className="font-medium text-slate-700 dark:text-slate-300">Otras encontradas ({fDisc.length})</span></span>
                        {count > 0 && <span className="text-xs text-sky-600 font-medium">{count} seleccionadas</span>}
                      </span>
                    </button>
                    {isDisc && <div className="px-4 pb-3 space-y-1.5">
                      <p className="text-xs text-slate-400 -mt-1 mb-1">Desde ciudadanos, no registradas en este sector. Selecciona 1 o mas para unificar.</p>
                      {unifySectorId === sector.sector_id ? (
                        <div className="flex flex-col gap-2 mb-2 p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 whitespace-nowrap">Unificar en:</span>
                            <select value={mergeTargetId} onChange={(e) => setMergeTargetId(e.target.value)}
                              className="rounded border px-2 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white flex-1">
                              <option value="new">+ Crear nueva urbanizacion</option>
                              {urbs.map(urb => (
                                <option key={urb.community_id} value={urb.community_id}>
                                  N{'\u00B0'} {urb.community_number} - {urb.full_name || urb.short_name}
                                </option>
                              ))}
                            </select>
                          </div>
                          {mergeTargetId === "new" && (
                            <input type="text" value={unifyCanonical} onChange={(e) => setUnifyCanonical(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleUnify() }} placeholder="Nombre unificado (ej: Urb. El Rosal)" className="w-full rounded border px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white" autoFocus />
                          )}
                          <div className="flex gap-2">
                            <Button onClick={handleUnify} className="bg-sky-600 hover:bg-sky-700 text-sm"><FoldVertical size={14} className="mr-1" /> Unificar</Button>
                            <Button onClick={() => { setUnifySectorId(null); setUnifyCanonical(""); setMergeTargetId("new") }} className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-white text-sm">Cancelar</Button>
                          </div>
                        </div>
                      ) : count >= 1 && (
                        <div className="mb-2"><Button onClick={() => openUnify(sector.sector_id!)} className="bg-emerald-600 hover:bg-emerald-700 text-xs"><FoldVertical size={14} className="mr-1" /> Unificar {count} seleccionadas</Button></div>
                      )}
                      {fDisc.map(u => { const isSel = selected.get(sector.sector_id!)?.has(u.name) ?? false; return (
                        <div key={u.name} onClick={() => toggleSelect(sector.sector_id!, u.name)}
                          className={`flex items-center justify-between rounded border px-3 py-1.5 cursor-pointer transition-colors ${isSel ? "border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/20" : "border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}>
                          <div className="flex items-center gap-2 min-w-0"><input type="checkbox" checked={isSel} onChange={() => {}} className="rounded shrink-0" /><span className="text-sm text-slate-700 dark:text-slate-200 truncate">{u.name}</span>{u.google_maps_link && <a href={u.google_maps_link} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="inline-flex items-center gap-0.5 text-xs text-sky-600 hover:text-sky-700 shrink-0"><MapPin size={12} /> Maps</a>}</div>
                          <span className="text-xs text-slate-400 shrink-0 ml-2">{u.count} ciudadanos</span>
                        </div>
                      )})}
                    </div>}
                  </div>}
                </div>}
              </Card>
            )
          })}
          {sectors.length === 0 && !isLoading && <Card className="border-0 shadow-sm"><CardContent className="flex flex-col items-center justify-center py-16 text-center text-slate-400"><p className="text-lg font-medium text-slate-500 dark:text-slate-400">No hay sectores creados</p><p className="text-sm mt-1">Crea tu primer sector para empezar</p></CardContent></Card>}
        </div>
      )}
    </div>
  )
}
