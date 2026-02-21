'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Star, Search } from 'lucide-react'

interface Juice {
  id: string
  name: string
  flavorSummary: string | null
  vgRatio: number | null
  pgRatio: number | null
  nicStrengths: number[]
  brand: { name: string }
  tags: { tag: { name: string } }[]
  stats: { avgRating: number; reviewCount: number } | null
}

export default function JuicesPage() {
  const [juices, setJuices] = useState<Juice[]>([])
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Debounce the search query
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setIsLoading(true)
    const params = new URLSearchParams()
    if (debouncedQuery) params.set('q', debouncedQuery)

    fetch(`/api/juices?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        setJuices(data)
        setIsLoading(false)
      })
      .catch(() => setIsLoading(false))
  }, [debouncedQuery])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Browse Juices</h1>
        <p className="text-muted-foreground">
          Discover and compare e-juices rated by the community
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by juice or brand name..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-5 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2 mt-1" />
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : juices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {juices.map(juice => (
            <Card key={juice.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg">
                  <Link href={`/juices/${juice.id}`} className="hover:text-primary">
                    {juice.brand.name} — {juice.name}
                  </Link>
                </CardTitle>
                <CardDescription>
                  {juice.flavorSummary || 'No description available'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">
                      {juice.stats?.avgRating?.toFixed(1) || '—'}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      ({juice.stats?.reviewCount || 0} reviews)
                    </span>
                  </div>
                  {juice.vgRatio && juice.pgRatio && (
                    <span className="text-xs text-muted-foreground">
                      {juice.vgRatio}/{juice.pgRatio} VG/PG
                    </span>
                  )}
                </div>

                {juice.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {juice.tags.slice(0, 3).map(t => (
                      <span
                        key={t.tag.name}
                        className="px-2 py-0.5 bg-secondary text-secondary-foreground rounded text-xs"
                      >
                        {t.tag.name}
                      </span>
                    ))}
                  </div>
                )}

                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href={`/juices/${juice.id}`}>View Reviews</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">
              {query ? `No juices found for "${query}"` : 'No juices in the catalog yet.'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
