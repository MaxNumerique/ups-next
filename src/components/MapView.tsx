'use client'

import { useCallback, useMemo, useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, useMapEvents } from 'react-leaflet'
import type { LatLngLiteral } from 'leaflet'
import L from 'leaflet'

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { totalDistanceKm } from '@/lib/geo'

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x as unknown as string,
  iconUrl: markerIcon as unknown as string,
  shadowUrl: markerShadow as unknown as string,
})

function ClickToAddMarker({ onAdd }: { onAdd: (latlng: LatLngLiteral) => void }) {
  useMapEvents({
    click: (e) => onAdd(e.latlng),
  })
  return null
}

export default function MapView() {
  const [points, setPoints] = useState<LatLngLiteral[]>([])
  const [speedKmh, setSpeedKmh] = useState<number>(60) // vitesse du drone (km/h)

  const onAddPoint = useCallback((latlng: LatLngLiteral) => {
    setPoints((prev) => [...prev, latlng])
  }, [])

  const clearAll = useCallback(() => setPoints([]), [])
  const removeLast = useCallback(() => setPoints((prev) => prev.slice(0, -1)), [])

  const distanceKm = useMemo(() => totalDistanceKm(points), [points])
  const etaMinutes = useMemo(() => {
    if (!speedKmh || speedKmh <= 0 || distanceKm <= 0) return 0
    return (distanceKm / speedKmh) * 60
  }, [distanceKm, speedKmh])

  const center: LatLngLiteral = points[0] ?? { lat: 48.8566, lng: 2.3522 } // Paris par défaut

  const [routeName, setRouteName] = useState<string>('')
  const [savedRoutes, setSavedRoutes] = useState<
    { id: number; name: string; points: LatLngLiteral[] }[]
  >([])
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null)

  const LIGHT_TILES = useMemo(
    () => ({
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
    }),
    []
  )
  const DARK_TILES = useMemo(
    () => ({
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    }),
    []
  )

  const [darkMap, setDarkMap] = useState(false)
  useEffect(() => {
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    const themeAttr = typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme')
      : null
    if (themeAttr === 'dark' || prefersDark) setDarkMap(true)
  }, [])

  // Charger les itinéraires au montage
  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/routes')
      if (res.ok) {
        const data = (await res.json()) as { id: number; name: string; points: LatLngLiteral[] }[]
        setSavedRoutes(data)
      }
    }
    load()
  }, [])

  const saveRoute = useCallback(async () => {
    if (!routeName.trim() || points.length < 2) return
    const res = await fetch('/api/routes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: routeName.trim(), points }),
    })
    if (res.ok) {
      const created = (await res.json()) as { id: number; name: string; points: LatLngLiteral[] }
      setSavedRoutes((prev) => [created, ...prev])
      setRouteName('')
    }
  }, [routeName, points])

  const loadRoute = useCallback(
    (id: number) => {
      setSelectedRouteId(id)
      const r = savedRoutes.find((x) => x.id === id)
      if (r) setPoints(r.points)
    },
    [savedRoutes]
  )

  const deleteRoute = useCallback(async () => {
    if (!selectedRouteId) return
    const res = await fetch(`/api/routes/${selectedRouteId}`, { method: 'DELETE' })
    if (res.status === 204) {
      setSavedRoutes((prev) => prev.filter((r) => r.id !== selectedRouteId))
      setSelectedRouteId(null)
    }
  }, [selectedRouteId])

  return (
    <div className="relative h-[100vh] w-[100vw]">
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100vh', width: '100vw' }}
      >
        <TileLayer
          attribution={darkMap ? DARK_TILES.attribution : LIGHT_TILES.attribution}
          url={darkMap ? DARK_TILES.url : LIGHT_TILES.url}
        />
        <ClickToAddMarker onAdd={onAddPoint} />

        {points.map((p, idx) => (
          <Marker key={`${p.lat}-${p.lng}-${idx}`} position={p} />
        ))}

        {points.length >= 2 && (
          <Polyline positions={points} color="royalblue" weight={4} />
        )}
      </MapContainer>

      <div className="absolute top-4 left-4 right-4 md:right-auto md:w-[460px] z-[1000]">
        <div className="card bg-base-100/90 backdrop-blur shadow">
          <div className="card-body">
            <div className="flex items-center justify-between gap-2">
              <h2 className="card-title">Planification Drone</h2>
              <div className="badge badge-info">{points.length} point(s)</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Vitesse (km/h)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  className="input input-bordered"
                  value={speedKmh}
                  onChange={(e) => setSpeedKmh(parseFloat(e.target.value))}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-xs">Distance</div>
                  <div className="text-lg font-semibold text-primary">
                    {distanceKm.toFixed(2)} km
                  </div>
                </div>
                <div>
                  <div className="text-xs">ETA</div>
                  <div className="text-lg font-semibold">{etaMinutes.toFixed(1)} min</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                className="btn btn-warning"
                onClick={removeLast}
                disabled={points.length === 0}
              >
                Retirer dernier point
              </button>
              <button
                className="btn btn-error"
                onClick={clearAll}
                disabled={points.length === 0}
              >
                Réinitialiser
              </button>
            </div>

            <div className="mt-2 grid gap-2">
              <label className="label">
                <span className="label-text">Nom de l’itinéraire</span>
              </label>
              <input
                type="text"
                className="input input-bordered w-full"
                placeholder="Ex: Tournée centre-ville"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
              />
              <button
                className="btn btn-primary"
                onClick={saveRoute}
                disabled={routeName.trim() === '' || points.length < 2}
                title={points.length < 2 ? 'Ajoutez au moins 2 points' : ''}
              >
                Enregistrer
              </button>
            </div>

            <div className="divider my-3">Itinéraires sauvegardés</div>
            {savedRoutes.length === 0 ? (
              <div className="text-sm opacity-70">
                Aucun itinéraire sauvegardé pour le moment.
              </div>
            ) : (
              <div className="grid gap-2">
                <select
                  className="select select-bordered w-full"
                  value={selectedRouteId ?? ''}
                  onChange={(e) => {
                    const v = e.target.value
                    setSelectedRouteId(v ? parseInt(v, 10) : null)
                  }}
                >
                  <option value="">— Sélectionnez un itinéraire —</option>
                  {savedRoutes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (#{r.id})
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button
                    className="btn btn-outline btn-primary flex-1"
                    onClick={() => {
                      if (selectedRouteId != null) loadRoute(selectedRouteId)
                    }}
                    disabled={selectedRouteId == null}
                  >
                    Charger
                  </button>
                  <button
                    className="btn btn-outline btn-error"
                    onClick={deleteRoute}
                    disabled={selectedRouteId == null}
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}