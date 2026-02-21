import { prisma } from '../src/lib/db'

// Mock review data to demonstrate the review scraping functionality
const mockReviews = [
  {
    brand: 'Naked 100',
    juiceName: 'Lava Flow',
    reviews: [
      {
        rating: 9,
        title: 'Amazing tropical blend!',
        body: 'This juice is absolutely incredible. The strawberry and coconut blend perfectly with the pineapple. Great for all-day vaping, not too sweet but very flavorful. Highly recommend!',
        author: 'VapeMaster123',
        verified: true,
        device: 'Caliburn G2',
        nicStrength: 6
      },
      {
        rating: 8,
        title: 'Solid tropical flavor',
        body: 'Really good tropical mix. The pineapple is the star here, with nice coconut undertones. Strawberry could be a bit more prominent but overall very enjoyable.',
        author: 'CloudChaser',
        verified: true,
        device: 'Voopoo Drag 3',
        nicStrength: 3
      },
      {
        rating: 7,
        title: 'Good but not great',
        body: 'Decent tropical flavor. The coconut is nice but the strawberry is barely there. Still a good vape for the price point.',
        author: 'FlavorHunter',
        verified: false,
        device: 'Geekvape Aegis',
        nicStrength: 6
      }
    ]
  },
  {
    brand: 'Vapetasia',
    juiceName: 'Killer Kustard',
    reviews: [
      {
        rating: 10,
        title: 'Perfect custard!',
        body: 'This is hands down the best vanilla custard I\'ve ever tried. Rich, creamy, and not overly sweet. The vanilla is perfectly balanced. Will definitely buy again!',
        author: 'CustardLover',
        verified: true,
        device: 'Freemax Maxus',
        nicStrength: 3
      },
      {
        rating: 8,
        title: 'Great custard flavor',
        body: 'Really solid vanilla custard. Creamy and smooth with good vanilla notes. Not too sweet which I appreciate. Good for dessert lovers.',
        author: 'SweetTooth',
        verified: true,
        device: 'Smok Nord 4',
        nicStrength: 6
      },
      {
        rating: 6,
        title: 'Decent but could be better',
        body: 'The custard flavor is okay but a bit artificial tasting. The vanilla is there but not as rich as I expected. Average for the price.',
        author: 'HonestReviewer',
        verified: true,
        device: 'Uwell Caliburn',
        nicStrength: 12
      }
    ]
  },
  {
    brand: 'Dinner Lady',
    juiceName: 'Lemon Tart',
    reviews: [
      {
        rating: 9,
        title: 'Zesty and delicious!',
        body: 'The lemon is perfectly tart and the meringue adds a nice sweetness. Great balance of flavors. Very authentic lemon tart taste. Love it!',
        author: 'CitrusFan',
        verified: true,
        device: 'Aspire Nautilus',
        nicStrength: 6
      },
      {
        rating: 7,
        title: 'Good lemon flavor',
        body: 'Nice lemon taste but the meringue could be more prominent. The tartness is good but it could use more sweetness to balance it out.',
        author: 'LemonLover',
        verified: true,
        device: 'Innokin Zlide',
        nicStrength: 3
      }
    ]
  },
  {
    brand: 'Coastal Clouds',
    juiceName: 'Blood Orange Mango',
    reviews: [
      {
        rating: 8,
        title: 'Refreshing tropical mix',
        body: 'Great combination of blood orange and mango. The orange is tangy and the mango is sweet. Very refreshing and not too sweet. Perfect for summer vaping.',
        author: 'TropicalVibes',
        verified: true,
        device: 'Vaporesso XROS',
        nicStrength: 6
      },
      {
        rating: 9,
        title: 'Amazing fruit blend',
        body: 'The blood orange really shines here with the mango providing a nice sweet backdrop. Very authentic fruit flavors. Highly recommend for fruit lovers!',
        author: 'FruitMaster',
        verified: true,
        device: 'Lost Vape Ursa',
        nicStrength: 3
      }
    ]
  }
]

export async function seedMockReviews() {
  console.log('Seeding mock review data...')
  
  for (const mockData of mockReviews) {
    try {
      // Find the juice
      const juice = await prisma.juice.findFirst({
        where: {
          name: mockData.juiceName,
          brand: {
            name: mockData.brand
          }
        }
      })

      if (!juice) {
        console.log(`Juice not found: ${mockData.brand} - ${mockData.juiceName}`)
        continue
      }

      console.log(`Adding ${mockData.reviews.length} reviews for ${mockData.brand} - ${mockData.juiceName}`)

      for (const review of mockData.reviews) {
        // Create or find user
        const user = await prisma.user.upsert({
          where: { email: `mock-${review.author.toLowerCase()}@juicereviews.com` },
          update: {},
          create: {
            email: `mock-${review.author.toLowerCase()}@juicereviews.com`,
            handle: review.author.toLowerCase(),
            passwordHash: 'mock-review-user',
            isModerator: false,
            reputation: Math.floor(Math.random() * 50) + 10 // Random reputation 10-60
          }
        })

        // Create review
        await prisma.review.upsert({
          where: {
            userId_juiceId: {
              userId: user.id,
              juiceId: juice.id
            }
          },
          update: {
            rating: review.rating,
            title: review.title,
            body: review.body,
            purchaseVerified: review.verified,
            deviceUsed: review.device,
            nicStrength: review.nicStrength
          },
          create: {
            userId: user.id,
            juiceId: juice.id,
            rating: review.rating,
            title: review.title,
            body: review.body,
            purchaseVerified: review.verified,
            deviceUsed: review.device,
            nicStrength: review.nicStrength
          }
        })
      }
    } catch (error) {
      console.error(`Error seeding reviews for ${mockData.brand} - ${mockData.juiceName}:`, error)
    }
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

  console.log('Mock review data seeded successfully!')
}

// Run if called directly
if (require.main === module) {
  seedMockReviews().then(() => {
    console.log('Mock data seeding completed')
    process.exit(0)
  }).catch(error => {
    console.error('Mock data seeding error:', error)
    process.exit(1)
  })
}
