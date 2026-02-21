import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { reviewSchema } from '@/lib/validations'
import { rateLimit, getClientIP } from '@/lib/rateLimit'
import { calculateWilsonScore } from '@/lib/utils'

export async function GET() {
  try {
    const latest = await prisma.review.findMany({
      include: { 
        user: { select: { handle: true, reputation: true } }, 
        juice: { 
          select: { 
            name: true, 
            brand: { select: { name: true } } 
          } 
        } 
      },
      orderBy: { createdAt: 'desc' },
      take: 20
    })
    
    return Response.json(latest)
  } catch (error) {
    console.error('Error fetching reviews:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const ip = getClientIP(req)
    const rl = rateLimit(`rev:${ip}`, 5, 60_000)
    if (!rl.ok) {
      return new Response(`Rate limit exceeded. Retry in ${rl.retryAfter}s`, { 
        status: 429 
      })
    }

    const body = await req.json()
    const parsed = reviewSchema.safeParse(body)
    
    if (!parsed.success) {
      return new Response(JSON.stringify(parsed.error.flatten()), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Check if user already reviewed this juice
    const existingReview = await prisma.review.findUnique({
      where: {
        userId_juiceId: {
          userId: (session.user as any).id,
          juiceId: parsed.data.juiceId
        }
      }
    })

    if (existingReview) {
      return new Response('You have already reviewed this juice', { status: 409 })
    }

    const created = await prisma.review.create({
      data: {
        userId: (session.user as any).id,
        juiceId: parsed.data.juiceId,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        body: parsed.data.body,
        purchaseVerified: parsed.data.purchaseVerified ?? false,
        deviceUsed: parsed.data.deviceUsed ?? null,
        nicStrength: parsed.data.nicStrength ?? null
      }
    })

    // Update rollups
    await prisma.$transaction(async tx => {
      const agg = await tx.review.aggregate({
        where: { juiceId: parsed.data.juiceId },
        _avg: { rating: true },
        _count: { _all: true },
        _max: { createdAt: true }
      })
      
      const n = agg._count._all
      const avg = Number(agg._avg.rating || 0)
      // Treat avg/10 as the success proportion with n actual reviews for proper CI
      const wilsonScore = calculateWilsonScore(avg / 10 * n, n)
      
      await tx.juiceStats.upsert({
        where: { juiceId: parsed.data.juiceId },
        create: { 
          juiceId: parsed.data.juiceId, 
          reviewCount: n, 
          avgRating: avg, 
          wilsonScore: wilsonScore, 
          lastReviewAt: agg._max.createdAt ?? new Date() 
        },
        update: { 
          reviewCount: n, 
          avgRating: avg, 
          wilsonScore: wilsonScore, 
          lastReviewAt: agg._max.createdAt ?? new Date() 
        }
      })
    })

    return Response.json(created, { status: 201 })
  } catch (error) {
    console.error('Error creating review:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
