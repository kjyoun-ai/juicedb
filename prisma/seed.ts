import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@juicereviews.com' },
    update: {},
    create: {
      email: 'admin@juicereviews.com',
      handle: 'admin',
      passwordHash: adminPassword,
      isModerator: true,
      reputation: 100
    }
  })

  // Create test user
  const testPassword = await bcrypt.hash('test123', 10)
  const testUser = await prisma.user.upsert({
    where: { email: 'test@juicereviews.com' },
    update: {},
    create: {
      email: 'test@juicereviews.com',
      handle: 'testuser',
      passwordHash: testPassword,
      isModerator: false,
      reputation: 50
    }
  })

  // Create sample brands
  const brands = [
    { name: 'Naked 100', country: 'USA', website: 'https://naked100.com' },
    { name: 'Vapetasia', country: 'USA', website: 'https://vapetasia.com' },
    { name: 'Dinner Lady', country: 'UK', website: 'https://dinnerlady.com' },
    { name: 'Coastal Clouds', country: 'USA', website: 'https://coastalclouds.com' },
    { name: 'Air Factory', country: 'USA', website: 'https://airfactory.com' }
  ]

  const createdBrands = []
  for (const brandData of brands) {
    const brand = await prisma.brand.upsert({
      where: { name: brandData.name },
      update: {},
      create: brandData
    })
    createdBrands.push(brand)
  }

  // Create sample juices
  const juices = [
    {
      brand: 'Naked 100',
      name: 'Lava Flow',
      description: 'A tropical blend of strawberry, coconut, and pineapple',
      vgRatio: 70,
      pgRatio: 30,
      nicTypes: ['freebase', 'salt'],
      nicStrengths: [0, 3, 6, 12, 35, 50],
      flavorSummary: 'Tropical strawberry coconut pineapple'
    },
    {
      brand: 'Naked 100',
      name: 'Hawaiian POG',
      description: 'Passion fruit, orange, and guava blend',
      vgRatio: 70,
      pgRatio: 30,
      nicTypes: ['freebase', 'salt'],
      nicStrengths: [0, 3, 6, 12, 35, 50],
      flavorSummary: 'Passion fruit orange guava'
    },
    {
      brand: 'Vapetasia',
      name: 'Killer Kustard',
      description: 'Rich and creamy vanilla custard',
      vgRatio: 80,
      pgRatio: 20,
      nicTypes: ['freebase'],
      nicStrengths: [0, 3, 6, 12],
      flavorSummary: 'Vanilla custard'
    },
    {
      brand: 'Dinner Lady',
      name: 'Lemon Tart',
      description: 'Zesty lemon curd with meringue pie',
      vgRatio: 70,
      pgRatio: 30,
      nicTypes: ['freebase'],
      nicStrengths: [0, 3, 6, 12],
      flavorSummary: 'Lemon curd meringue pie'
    },
    {
      brand: 'Coastal Clouds',
      name: 'Blood Orange Mango',
      description: 'Sweet blood orange with tropical mango',
      vgRatio: 70,
      pgRatio: 30,
      nicTypes: ['freebase', 'salt'],
      nicStrengths: [0, 3, 6, 12, 35, 50],
      flavorSummary: 'Blood orange mango'
    }
  ]

  const createdJuices = []
  for (const juiceData of juices) {
    const brand = createdBrands.find(b => b.name === juiceData.brand)
    if (!brand) continue

    const juice = await prisma.juice.upsert({
      where: {
        brandId_name: {
          brandId: brand.id,
          name: juiceData.name
        }
      },
      update: {},
      create: {
        brandId: brand.id,
        name: juiceData.name,
        description: juiceData.description,
        vgRatio: juiceData.vgRatio,
        pgRatio: juiceData.pgRatio,
        nicTypes: juiceData.nicTypes,
        nicStrengths: juiceData.nicStrengths,
        flavorSummary: juiceData.flavorSummary
      }
    })
    createdJuices.push(juice)
  }

  // Create sample reviews
  const reviews = [
    {
      juice: 'Lava Flow',
      brand: 'Naked 100',
      userId: testUser.id,
      rating: 9,
      title: 'Amazing tropical flavor!',
      body: 'This is one of my all-time favorites. The strawberry and coconut blend perfectly with the pineapple. Great for all-day vaping.',
      purchaseVerified: true,
      deviceUsed: 'Caliburn G2',
      nicStrength: 6
    },
    {
      juice: 'Killer Kustard',
      brand: 'Vapetasia',
      userId: testUser.id,
      rating: 8,
      title: 'Solid custard',
      body: 'Really good vanilla custard flavor. Not too sweet, not too bland. Perfect for dessert lovers.',
      purchaseVerified: true,
      deviceUsed: 'Voopoo Drag 3',
      nicStrength: 3
    },
    {
      juice: 'Lemon Tart',
      brand: 'Dinner Lady',
      userId: admin.id,
      rating: 7,
      title: 'Good but not great',
      body: 'The lemon is nice and tart, but the meringue could be more prominent. Still a decent vape.',
      purchaseVerified: true,
      deviceUsed: 'Geekvape Aegis',
      nicStrength: 6
    }
  ]

  for (const reviewData of reviews) {
    const juice = createdJuices.find(j => j.name === reviewData.juice)
    if (!juice) continue

    await prisma.review.upsert({
      where: {
        userId_juiceId: {
          userId: reviewData.userId,
          juiceId: juice.id
        }
      },
      update: {},
      create: {
        userId: reviewData.userId,
        juiceId: juice.id,
        rating: reviewData.rating,
        title: reviewData.title,
        body: reviewData.body,
        purchaseVerified: reviewData.purchaseVerified,
        deviceUsed: reviewData.deviceUsed,
        nicStrength: reviewData.nicStrength
      }
    })
  }

  // Create flavor tags
  const flavorTags = [
    'Fruit', 'Dessert', 'Custard', 'Tropical', 'Citrus', 'Berry', 'Cream', 'Vanilla', 'Strawberry', 'Mango'
  ]

  for (const tagName of flavorTags) {
    await prisma.flavorTag.upsert({
      where: { name: tagName },
      update: {},
      create: { name: tagName }
    })
  }

  // Update juice stats
  const allJuices = await prisma.juice.findMany()
  for (const juice of allJuices) {
    const agg = await prisma.review.aggregate({
      where: { juiceId: juice.id },
      _avg: { rating: true },
      _count: { _all: true },
      _max: { createdAt: true }
    })

    const n = agg._count._all
    const avg = Number(agg._avg.rating || 0)
    const wilsonScore = n > 0 ? (avg / 10) * n : 0

    await prisma.juiceStats.upsert({
      where: { juiceId: juice.id },
      create: {
        juiceId: juice.id,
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
  }

  console.log('Seed completed successfully!')
  console.log(`Created ${createdBrands.length} brands`)
  console.log(`Created ${createdJuices.length} juices`)
  console.log(`Created admin user: admin@juicereviews.com / admin123`)
  console.log(`Created test user: test@juicereviews.com / test123`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
