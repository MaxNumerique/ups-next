import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type Point = { lat: number; lng: number }

export const runtime = 'nodejs'

export async function GET() {
  const routes = await prisma.route.findMany({
    include: { waypoints: { orderBy: { order: 'asc' } } },
    orderBy: { createdAt: 'desc' },
  })
  const data = routes.map((r: { id: number; name: string; waypoints: { lat: number; lng: number }[] }) => ({
    id: r.id,
    name: r.name,
    points: r.waypoints.map((w: { lat: number; lng: number }) => ({ lat: w.lat, lng: w.lng })),
  }))
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body.name !== 'string' || !Array.isArray(body.points)) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }
  const points = (body.points as Point[]).filter(
    (p: Point) =>
      p &&
      typeof p.lat === 'number' &&
      typeof p.lng === 'number' &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lng)
  )
  if (points.length < 2) {
    return NextResponse.json({ error: 'Need at least 2 points' }, { status: 400 })
  }

  const created = await prisma.route.create({
    data: {
      name: body.name.trim(),
      waypoints: {
        create: points.map((p: Point, i) => ({ lat: p.lat, lng: p.lng, order: i })),
      },
    },
    include: { waypoints: { orderBy: { order: 'asc' } } },
  })

  const dto = {
    id: created.id,
    name: created.name,
    points: created.waypoints.map((w: { lat: number; lng: number }) => ({ lat: w.lat, lng: w.lng })),
  }
  return NextResponse.json(dto, { status: 201 })
}