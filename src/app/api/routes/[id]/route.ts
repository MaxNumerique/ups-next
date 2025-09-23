import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const numId = Number(id)
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  }

  const route = await prisma.route.findUnique({
    where: { id: numId },
    include: { waypoints: { orderBy: { order: 'asc' } } },
  })

  if (!route) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json({
    id: route.id,
    name: route.name,
    points: route.waypoints.map((w) => ({ lat: w.lat, lng: w.lng })),
  })
}

export async function DELETE(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const numId = Number(id)
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 })
  }

  await prisma.route.delete({ where: { id: numId } })
  return NextResponse.json({ message: 'Deleted' }, { status: 204 })
}
