import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

export async function GET(
  _: NextRequest,
  context: { params: { id: string } }
) {
  const { id } = context.params

  const route = await prisma.route.findUnique({
    where: { id },
    include: { waypoints: { orderBy: { order: 'asc' } } },
  })

  if (!route) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json({
    id: route.id,
    name: route.name,
    points: route.waypoints.map((w) => ({
      lat: w.lat,
      lng: w.lng,
    })),
  })
}


export async function DELETE(
  _: NextRequest,
  context: { params: { id: string } }
) {
  const { id } = context.params

  await prisma.route.delete({ where: { id } })
  return NextResponse.json({ message: 'Deleted' }, { status: 204 })
}
