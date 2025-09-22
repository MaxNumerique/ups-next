import type { LatLngLiteral } from 'leaflet'

const toRad = (deg: number) => (deg * Math.PI) / 180

export function haversineKm(a: LatLngLiteral, b: LatLngLiteral): number {
  const R = 6371 // Rayon de la Terre (km)
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2

  return 2 * R * Math.asin(Math.sqrt(h))
}

export function totalDistanceKm(points: LatLngLiteral[]): number {
  if (points.length < 2) return 0
  let sum = 0
  for (let i = 1; i < points.length; i++) {
    sum += haversineKm(points[i - 1], points[i])
  }
  return sum
}