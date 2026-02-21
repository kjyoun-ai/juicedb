import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Star, TrendingUp, Users } from 'lucide-react'

async function getTopJuices() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/juices`, { 
      cache: 'no-store' 
    })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

export default async function Home() {
  const juices = await getTopJuices()

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">
          The IMDb of E-Liquids
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Discover, review, and rate e-juices from the vaping community. 
          Find your next favorite flavor with unbiased, user-generated reviews.
        </p>
        <div className="flex justify-center space-x-4">
          <Button size="lg" asChild>
            <Link href="/juices">Browse Juices</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/submit">Write Review</Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Juices</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{juices.length}</div>
            <p className="text-xs text-muted-foreground">
              And growing daily
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Community Reviews</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {juices.reduce((sum: number, juice: any) => sum + (juice.stats?.reviewCount || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              From real vapers
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {juices.length > 0 
                ? (juices.reduce((sum: number, juice: any) => sum + (juice.stats?.avgRating || 0), 0) / juices.length).toFixed(1)
                : '0.0'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Out of 10
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Top Juices */}
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Top Rated Juices</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {juices.slice(0, 6).map((juice: any) => (
            <Card key={juice.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg">
                  <Link 
                    href={`/juices/${juice.id}`}
                    className="hover:text-primary"
                  >
                    {juice.brand.name} — {juice.name}
                  </Link>
                </CardTitle>
                <CardDescription>
                  {juice.flavorSummary || 'No description available'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">
                      {juice.stats?.avgRating?.toFixed(1) || '—'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      ({juice.stats?.reviewCount || 0} reviews)
                    </span>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/juices/${juice.id}`}>View</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {juices.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground">
                No juices found. Be the first to add some!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
