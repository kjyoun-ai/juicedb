import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Star, ThumbsUp, ThumbsDown } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

async function getJuice(id: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/juices/${id}`, { 
      cache: 'no-store' 
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export default async function JuiceDetailPage({ params }: { params: { id: string } }) {
  const juice = await getJuice(params.id)

  if (!juice) {
    return (
      <div className="text-center py-8">
        <h1 className="text-2xl font-bold">Juice not found</h1>
        <p className="text-muted-foreground">The juice you're looking for doesn't exist.</p>
        <Button asChild className="mt-4">
          <Link href="/juices">Browse Juices</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Juice Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">{juice.brand.name} — {juice.name}</h1>
          <div className="flex items-center space-x-4 mt-2">
            <div className="flex items-center space-x-1">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              <span className="font-semibold">
                {juice.stats?.avgRating?.toFixed(1) || '—'}
              </span>
              <span className="text-muted-foreground">
                ({juice.stats?.reviewCount || 0} reviews)
              </span>
            </div>
            {juice.vgRatio && juice.pgRatio && (
              <span className="text-sm text-muted-foreground">
                {juice.vgRatio}/{juice.pgRatio} VG/PG
              </span>
            )}
          </div>
        </div>

        {juice.description && (
          <p className="text-muted-foreground">{juice.description}</p>
        )}

        {juice.flavorSummary && (
          <div>
            <h3 className="font-semibold">Flavor Profile</h3>
            <p className="text-muted-foreground">{juice.flavorSummary}</p>
          </div>
        )}

        {juice.tags && juice.tags.length > 0 && (
          <div>
            <h3 className="font-semibold">Tags</h3>
            <div className="flex flex-wrap gap-2 mt-1">
              {juice.tags.map((tag: any) => (
                <span 
                  key={tag.tag.id}
                  className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-sm"
                >
                  {tag.tag.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex space-x-4">
          <Button asChild>
            <Link href={`/submit?juiceId=${juice.id}`}>Write Review</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/juices">Back to Juices</Link>
          </Button>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Reviews</h2>
        
        {juice.reviews && juice.reviews.length > 0 ? (
          <div className="space-y-4">
            {juice.reviews.map((review: any) => (
              <Card key={review.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {review.user.handle}
                        {review.user.reputation > 0 && (
                          <span className="ml-2 text-sm text-muted-foreground">
                            (Rep: {review.user.reputation})
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription>
                        {formatDate(review.createdAt)}
                        {review.purchaseVerified && (
                          <span className="ml-2 text-green-600">✓ Verified Purchase</span>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold">{review.rating}/10</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {review.title && (
                    <h4 className="font-semibold mb-2">{review.title}</h4>
                  )}
                  <p className="whitespace-pre-wrap">{review.body}</p>
                  
                  {review.deviceUsed && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Device: {review.deviceUsed}
                      {review.nicStrength && ` • ${review.nicStrength}mg`}
                    </p>
                  )}

                  <div className="flex items-center space-x-4 mt-4">
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm">
                        <ThumbsUp className="h-4 w-4" />
                        <span className="ml-1">
                          {review.votes?.filter((v: any) => v.isHelpful).length || 0}
                        </span>
                      </Button>
                      <Button variant="ghost" size="sm">
                        <ThumbsDown className="h-4 w-4" />
                        <span className="ml-1">
                          {review.votes?.filter((v: any) => !v.isHelpful).length || 0}
                        </span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground">
                No reviews yet. Be the first to review this juice!
              </p>
              <Button asChild className="mt-4">
                <Link href={`/submit?juiceId=${juice.id}`}>Write First Review</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
