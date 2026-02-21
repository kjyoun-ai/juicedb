import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { brandCreateSchema } from '@/lib/validations'

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({ 
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { juices: true }
        }
      }
    })
    return Response.json(brands)
  } catch (error) {
    console.error('Error fetching brands:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user || !(session.user as any).isModerator) {
      return new Response('Forbidden', { status: 403 })
    }

    const body = await req.json()
    const parsed = brandCreateSchema.safeParse(body)
    
    if (!parsed.success) {
      return new Response(JSON.stringify(parsed.error.flatten()), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const brand = await prisma.brand.create({ 
      data: { 
        name: parsed.data.name, 
        country: parsed.data.country, 
        website: parsed.data.website 
      } 
    })
    
    return Response.json(brand, { status: 201 })
  } catch (error) {
    console.error('Error creating brand:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
