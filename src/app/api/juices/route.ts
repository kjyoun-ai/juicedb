import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { juiceCreateSchema } from '@/lib/validations'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q')?.trim()
    const tag = searchParams.get('tag')?.trim()
    const brand = searchParams.get('brand')?.trim()
    
    const where: any = {}
    
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } }, 
        { brand: { name: { contains: q, mode: 'insensitive' } } }
      ]
    }
    
    if (tag) {
      where.tags = { 
        some: { 
          tag: { 
            name: { equals: tag, mode: 'insensitive' } 
          } 
        } 
      }
    }
    
    if (brand) {
      where.brand = { name: { equals: brand, mode: 'insensitive' } }
    }

    const juices = await prisma.juice.findMany({
      where,
      include: { 
        brand: true, 
        stats: true, 
        tags: { include: { tag: true } } 
      },
      orderBy: [
        { stats: { wilsonScore: 'desc' } }, 
        { stats: { reviewCount: 'desc' } }
      ],
      take: 50
    })
    
    return Response.json(juices)
  } catch (error) {
    console.error('Error fetching juices:', error)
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
    const parsed = juiceCreateSchema.safeParse(body)
    
    if (!parsed.success) {
      return new Response(JSON.stringify(parsed.error.flatten()), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const juice = await prisma.juice.create({ 
      data: {
        brandId: parsed.data.brandId,
        name: parsed.data.name,
        description: parsed.data.description,
        vgRatio: parsed.data.vgRatio ?? null,
        pgRatio: parsed.data.pgRatio ?? null,
        nicTypes: parsed.data.nicTypes,
        nicStrengths: parsed.data.nicStrengths,
        flavorSummary: parsed.data.flavorSummary ?? null
      }
    })
    
    return Response.json(juice, { status: 201 })
  } catch (error) {
    console.error('Error creating juice:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
