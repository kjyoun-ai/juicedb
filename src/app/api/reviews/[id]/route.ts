import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const body = await req.json()
    const review = await prisma.review.findUnique({ 
      where: { id: params.id } 
    })
    
    if (!review || review.userId !== (session.user as any).id) {
      return new Response('Forbidden', { status: 403 })
    }

    const updated = await prisma.review.update({ 
      where: { id: params.id }, 
      data: { 
        title: body.title ?? null, 
        body: body.body ?? undefined, 
        rating: body.rating ?? undefined 
      } 
    })
    
    return Response.json(updated)
  } catch (error) {
    console.error('Error updating review:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const review = await prisma.review.findUnique({ 
      where: { id: params.id } 
    })
    
    if (!review || review.userId !== (session.user as any).id) {
      return new Response('Forbidden', { status: 403 })
    }

    await prisma.review.delete({ where: { id: params.id } })
    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('Error deleting review:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
