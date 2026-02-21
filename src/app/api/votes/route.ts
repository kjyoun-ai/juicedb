import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 })
    }

    const { reviewId, isHelpful } = await req.json()
    
    if (typeof reviewId !== 'string' || typeof isHelpful !== 'boolean') {
      return new Response('Invalid request body', { status: 400 })
    }

    // Check if user is trying to vote on their own review
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      select: { userId: true }
    })

    if (!review) {
      return new Response('Review not found', { status: 404 })
    }

    if (review.userId === (session.user as any).id) {
      return new Response('Cannot vote on your own review', { status: 403 })
    }

    const vote = await prisma.reviewVote.upsert({
      where: { 
        reviewId_userId: { 
          reviewId, 
          userId: (session.user as any).id 
        } 
      },
      update: { isHelpful },
      create: { 
        reviewId, 
        userId: (session.user as any).id, 
        isHelpful 
      }
    })
    
    return Response.json(vote, { status: 201 })
  } catch (error) {
    console.error('Error creating vote:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
