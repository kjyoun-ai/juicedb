import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'

async function getBrands() {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/brands`, { 
      cache: 'no-store' 
    })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

export default async function BrandsPage() {
  const brands = await getBrands()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Brands</h1>
        <p className="text-muted-foreground">
          Discover e-juice brands and their offerings
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {brands.map((brand: any) => (
          <Card key={brand.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <CardTitle className="text-xl">
                <Link 
                  href={`/brands/${brand.id}`}
                  className="hover:text-primary"
                >
                  {brand.name}
                </Link>
              </CardTitle>
              <CardDescription>
                {brand.country && `${brand.country} • `}
                {brand._count.juices} juices
              </CardDescription>
            </CardHeader>
            <CardContent>
              {brand.website && (
                <a 
                  href={brand.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  Visit Website →
                </a>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {brands.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">
              No brands found. Check back later!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
