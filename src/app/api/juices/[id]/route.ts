import { prisma } from '@/lib/db'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const juice = await prisma.juice.findUnique({
      where: { id: params.id },
      include: {
        brand: true,
        tags: { include: { tag: true } },
        stats: true,
        reviews: {
          include: { 
            user: { select: { id: true, handle: true, reputation: true } }, 
            votes: true 
          },
          orderBy: { createdAt: 'desc' },
          take: 20
        }
      }
    })
    
    if (!juice) {
      return new Response('Not found', { status: 404 })
    }
    
    return Response.json(juice)
  } catch (error) {
    console.error('Error fetching juice:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
