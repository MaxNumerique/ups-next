import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
async function getIdParam(params: { id: string } | Promise<{ id: string }>) {
  return 'then' in params ? (await params).id : params.id
}

export async function GET(
  _: NextRequest,
  context: { params: { id: string } } | { params: Promise<{ id: string }> }
) {
  const id = await getIdParam(context.params)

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
  context: { params: { id: string } } | { params: Promise<{ id: string }> }
) {
  const id = await getIdParam(context.params)

  await prisma.route.delete({ where: { id } })
  return NextResponse.json({ message: 'Deleted' }, { status: 204 })
}
