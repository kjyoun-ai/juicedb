import { chromium, Browser, Page } from 'playwright'
import { prisma } from '../src/lib/db'

interface AdvancedJuice {
  brand: string
  name: string
  description?: string
  price?: number
  inStock?: boolean
  url?: string
  reviews?: AdvancedReview[]
}

interface AdvancedReview {
  rating: number
  title?: string
  body: string
  author: string
  date: string
  verified?: boolean
}

class AdvancedScraper {
  private browser: Browser | null = null
  private userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

  async init() {
    this.browser = await chromium.launch({ 
      headless: true,
      args: [
        '--no-sandbox', 
        '--disable-setuid-sandbox', 
        '--disable-blink-features=AutomationControlled',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    })
  }

  async close() {
    if (this.browser) {
      await this.browser.close()
    }
  }

  async delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  async scrapeWithRetry(url: string, maxRetries = 3): Promise<Page | null> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const page = await this.browser!.newPage()
        
        // Set realistic browser headers
        await page.setExtraHTTPHeaders({
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        })
        
        await page.goto(url, { 
          waitUntil: 'domcontentloaded',
          timeout: 30000 
        })

        await this.delay(2000 + (attempt * 1000)) // Progressive delay
        return page
      } catch (error) {
        console.log(`Attempt ${attempt} failed for ${url}:`, error)
        if (attempt === maxRetries) {
          return null
        }
        await this.delay(5000) // Wait before retry
      }
    }
    return null
  }

  async scrapeVaporDNA(): Promise<AdvancedJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    try {
      console.log('Scraping VaporDNA with advanced method...')
      const page = await this.scrapeWithRetry('https://www.vapordna.com/e-liquids/')
      
      if (!page) {
        console.log('Failed to load VaporDNA page')
        return []
      }

      const juices = await page.evaluate(() => {
        // Try to find any product-related elements
        const productElements = Array.from(document.querySelectorAll('*')).filter(el => {
          const text = el.textContent?.toLowerCase() || ''
          return text.includes('e-liquid') || text.includes('juice') || text.includes('vape')
        })

        const products: any[] = []
        
        // Look for links that might be products
        const links = Array.from(document.querySelectorAll('a'))
        for (const link of links) {
          const href = link.getAttribute('href') || ''
          const text = link.textContent?.trim() || ''
          
          if (href.includes('/product/') || href.includes('/e-liquid/') || 
              text.toLowerCase().includes('e-liquid') || text.toLowerCase().includes('juice')) {
            products.push({
              brand: 'Unknown Brand',
              name: text || 'Unknown Product',
              url: href.startsWith('http') ? href : `https://www.vapordna.com${href}`,
              price: undefined,
              inStock: true
            })
          }
        }

        return products.slice(0, 10) // Limit to 10 products
      })

      await page.close()
      console.log(`Found ${juices.length} juices from VaporDNA`)
      return juices
    } catch (error) {
      console.error('Error scraping VaporDNA:', error)
      return []
    }
  }

  async scrapeElementVape(): Promise<AdvancedJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    try {
      console.log('Scraping Element Vape with advanced method...')
      const page = await this.scrapeWithRetry('https://www.elementvape.com/e-liquids')
      
      if (!page) {
        console.log('Failed to load Element Vape page')
        return []
      }

      const juices = await page.evaluate(() => {
        const products: any[] = []
        
        // Look for any links that might be products
        const links = Array.from(document.querySelectorAll('a'))
        for (const link of links) {
          const href = link.getAttribute('href') || ''
          const text = link.textContent?.trim() || ''
          
          if (href.includes('/product/') || href.includes('/e-liquid/') || 
              text.toLowerCase().includes('e-liquid') || text.toLowerCase().includes('juice')) {
            products.push({
              brand: 'Unknown Brand',
              name: text || 'Unknown Product',
              url: href.startsWith('http') ? href : `https://www.elementvape.com${href}`,
              price: undefined,
              inStock: true
            })
          }
        }

        return products.slice(0, 10) // Limit to 10 products
      })

      await page.close()
      console.log(`Found ${juices.length} juices from Element Vape`)
      return juices
    } catch (error) {
      console.error('Error scraping Element Vape:', error)
      return []
    }
  }

  async scrapeDirectVapor(): Promise<AdvancedJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    try {
      console.log('Scraping Direct Vapor with advanced method...')
      const page = await this.scrapeWithRetry('https://www.directvapor.com/e-liquids/')
      
      if (!page) {
        console.log('Failed to load Direct Vapor page')
        return []
      }

      const juices = await page.evaluate(() => {
        const products: any[] = []
        
        // Look for any links that might be products
        const links = Array.from(document.querySelectorAll('a'))
        for (const link of links) {
          const href = link.getAttribute('href') || ''
          const text = link.textContent?.trim() || ''
          
          if (href.includes('/product/') || href.includes('/e-liquid/') || 
              text.toLowerCase().includes('e-liquid') || text.toLowerCase().includes('juice')) {
            products.push({
              brand: 'Unknown Brand',
              name: text || 'Unknown Product',
              url: href.startsWith('http') ? href : `https://www.directvapor.com${href}`,
              price: undefined,
              inStock: true
            })
          }
        }

        return products.slice(0, 10) // Limit to 10 products
      })

      await page.close()
      console.log(`Found ${juices.length} juices from Direct Vapor`)
      return juices
    } catch (error) {
      console.error('Error scraping Direct Vapor:', error)
      return []
    }
  }

  async saveJuices(juices: AdvancedJuice[], source: string) {
    console.log(`Saving ${juices.length} juices from ${source}...`)
    
    for (const juice of juices) {
      try {
        // Find or create brand
        const brand = await prisma.brand.upsert({
          where: { name: juice.brand },
          update: {},
          create: { name: juice.brand }
        })

        // Create juice
        const savedJuice = await prisma.juice.upsert({
          where: {
            brandId_name: {
              brandId: brand.id,
              name: juice.name
            }
          },
          update: {
            description: juice.description
          },
          create: {
            brandId: brand.id,
            name: juice.name,
            description: juice.description,
            nicTypes: ['freebase'],
            nicStrengths: []
          }
        })

        // If we have price data, create vendor and price listing
        if (juice.price && juice.url) {
          const vendor = await prisma.vendor.upsert({
            where: { name: source },
            update: {},
            create: { name: source, website: juice.url.split('/').slice(0, 3).join('/') }
          })

          await prisma.priceListing.upsert({
            where: {
              vendorId_juiceId: {
                vendorId: vendor.id,
                juiceId: savedJuice.id
              }
            },
            update: {
              price: juice.price,
              inStock: juice.inStock ?? true,
              lastSeen: new Date()
            },
            create: {
              vendorId: vendor.id,
              juiceId: savedJuice.id,
              price: juice.price,
              inStock: juice.inStock ?? true,
              url: juice.url
            }
          })
        }

        console.log(`✅ Saved: ${juice.brand} - ${juice.name}`)
      } catch (error) {
        console.error(`Error saving juice ${juice.brand} - ${juice.name}:`, error)
      }
    }
  }

  async run() {
    console.log('Starting advanced juice scraper...')
    
    try {
      await this.init()
      
      const allJuices: AdvancedJuice[] = []
      
      // Try multiple sites with retries
      const sites = [
        { name: 'VaporDNA', scraper: () => this.scrapeVaporDNA() },
        { name: 'Element Vape', scraper: () => this.scrapeElementVape() },
        { name: 'Direct Vapor', scraper: () => this.scrapeDirectVapor() }
      ]
      
      for (const site of sites) {
        try {
          console.log(`\n=== Attempting to scrape ${site.name} ===`)
          const juices = await site.scraper()
          
          if (juices.length > 0) {
            console.log(`✅ Successfully scraped ${juices.length} juices from ${site.name}`)
            await this.saveJuices(juices, site.name)
            allJuices.push(...juices)
          } else {
            console.log(`⚠️  No juices found from ${site.name}`)
          }
          
          await this.delay(3000)
        } catch (error) {
          console.error(`❌ Failed to scrape ${site.name}:`, error)
        }
      }
      
      if (allJuices.length === 0) {
        console.log('⚠️  No juices were successfully scraped from any site')
        console.log('This is common due to anti-bot measures on e-commerce sites')
      } else {
        console.log(`\n🎉 Advanced scraping completed! Total juices collected: ${allJuices.length}`)
      }
      
    } catch (error) {
      console.error('Advanced scraping failed:', error)
    } finally {
      await this.close()
    }
  }
}

// Run scraper if called directly
if (require.main === module) {
  const scraper = new AdvancedScraper()
  scraper.run().then(() => {
    console.log('Advanced scraper finished')
    process.exit(0)
  }).catch(error => {
    console.error('Advanced scraper error:', error)
    process.exit(1)
  })
}

export { AdvancedScraper }

