import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const id = Number(params.id)
  if (!Number.isFinite(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  const route = await prisma.route.findUnique({
    where: { id },
    include: { waypoints: { orderBy: { order: 'asc' } } },
  })
  if (!route) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const dto = {
    id: route.id,
    name: route.name,
    points: route.waypoints.map((w: { lat: number; lng: number }) => ({ lat: w.lat, lng: w.lng })),
  }
  return NextResponse.json(dto)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const id = Number(params.id)
  if (!Number.isFinite(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  await prisma.route.delete({ where: { id } })
  return NextResponse.json({ message: 'Deleted' }, { status: 204 })
}
