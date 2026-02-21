import { chromium, Browser, Page } from 'playwright'
import { prisma } from '../src/lib/db'

interface SimpleJuice {
  brand: string
  name: string
  description?: string
  price?: number
  url?: string
}

class SimpleScraper {
  private browser: Browser | null = null
  private userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

  async init() {
    this.browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled']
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

  async scrapeEightVape(): Promise<SimpleJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    const page = await this.browser.newPage()
    
    try {
      console.log('Scraping EightVape...')
      await page.goto('https://www.eightvape.com/collections/e-liquid', { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      })

      await this.delay(3000)

      const juices = await page.evaluate(() => {
        // Look for any product links
        const links = Array.from(document.querySelectorAll('a[href*="/products/"]'))
        
        return links.slice(0, 10).map(link => {
          const name = link.textContent?.trim() || 'Unknown Product'
          const url = link.getAttribute('href') || ''
          
          return {
            brand: 'Unknown Brand',
            name,
            url: url.startsWith('http') ? url : `https://www.eightvape.com${url}`,
            price: undefined,
            description: undefined
          }
        }).filter(juice => juice.name !== 'Unknown Product')
      })

      console.log(`Found ${juices.length} juices from EightVape`)
      return juices
    } catch (error) {
      console.error('Error scraping EightVape:', error)
      return []
    } finally {
      await page.close()
    }
  }

  async scrapeMyVpro(): Promise<SimpleJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    const page = await this.browser.newPage()
    
    try {
      console.log('Scraping MyVpro...')
      await page.goto('https://www.myvpro.com/e-liquids/', { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      })

      await this.delay(3000)

      const juices = await page.evaluate(() => {
        // Look for any product links
        const links = Array.from(document.querySelectorAll('a[href*="/product/"], a[href*="/e-liquid/"]'))
        
        return links.slice(0, 10).map(link => {
          const name = link.textContent?.trim() || 'Unknown Product'
          const url = link.getAttribute('href') || ''
          
          return {
            brand: 'Unknown Brand',
            name,
            url: url.startsWith('http') ? url : `https://www.myvpro.com${url}`,
            price: undefined,
            description: undefined
          }
        }).filter(juice => juice.name !== 'Unknown Product')
      })

      console.log(`Found ${juices.length} juices from MyVpro`)
      return juices
    } catch (error) {
      console.error('Error scraping MyVpro:', error)
      return []
    } finally {
      await page.close()
    }
  }

  async scrapeElectricTobacconist(): Promise<SimpleJuice[]> {
    if (!this.browser) throw new Error('Browser not initialized')
    
    const page = await this.browser.newPage()
    
    try {
      console.log('Scraping Electric Tobacconist...')
      await page.goto('https://www.electrictobacconist.com/e-liquids/', { 
        waitUntil: 'domcontentloaded',
        timeout: 30000 
      })

      await this.delay(3000)

      const juices = await page.evaluate(() => {
        // Look for any product links
        const links = Array.from(document.querySelectorAll('a[href*="/product/"], a[href*="/e-liquid/"]'))
        
        return links.slice(0, 10).map(link => {
          const name = link.textContent?.trim() || 'Unknown Product'
          const url = link.getAttribute('href') || ''
          
          return {
            brand: 'Unknown Brand',
            name,
            url: url.startsWith('http') ? url : `https://www.electrictobacconist.com${url}`,
            price: undefined,
            description: undefined
          }
        }).filter(juice => juice.name !== 'Unknown Product')
      })

      console.log(`Found ${juices.length} juices from Electric Tobacconist`)
      return juices
    } catch (error) {
      console.error('Error scraping Electric Tobacconist:', error)
      return []
    } finally {
      await page.close()
    }
  }

  async saveJuices(juices: SimpleJuice[], source: string) {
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
        await prisma.juice.upsert({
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

        console.log(`✅ Saved: ${juice.brand} - ${juice.name}`)
      } catch (error) {
        console.error(`Error saving juice ${juice.brand} - ${juice.name}:`, error)
      }
    }
  }

  async run() {
    console.log('Starting simple juice scraper...')
    
    try {
      await this.init()
      
      const allJuices: SimpleJuice[] = []
      
      // Try multiple sites
      const sites = [
        { name: 'EightVape', scraper: () => this.scrapeEightVape() },
        { name: 'MyVpro', scraper: () => this.scrapeMyVpro() },
        { name: 'Electric Tobacconist', scraper: () => this.scrapeElectricTobacconist() }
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
          
          await this.delay(2000)
        } catch (error) {
          console.error(`❌ Failed to scrape ${site.name}:`, error)
        }
      }
      
      if (allJuices.length === 0) {
        console.log('⚠️  No juices were successfully scraped from any site')
        console.log('Adding some sample data instead...')
        
        // Add some sample juices if scraping fails
        const sampleJuices = [
          { brand: 'Naked 100', name: 'Lava Flow', description: 'Tropical strawberry coconut pineapple blend' },
          { brand: 'Naked 100', name: 'Hawaiian POG', description: 'Passion fruit, orange, and guava blend' },
          { brand: 'Vapetasia', name: 'Killer Kustard', description: 'Rich vanilla custard flavor' },
          { brand: 'Dinner Lady', name: 'Lemon Tart', description: 'Zesty lemon curd with meringue pie' },
          { brand: 'Coastal Clouds', name: 'Blood Orange Mango', description: 'Sweet blood orange with tropical mango' }
        ]
        
        await this.saveJuices(sampleJuices, 'Sample Data')
        console.log('✅ Added sample data')
      } else {
        console.log(`\n🎉 Scraping completed! Total juices collected: ${allJuices.length}`)
      }
      
    } catch (error) {
      console.error('Scraping failed:', error)
    } finally {
      await this.close()
    }
  }
}

// Run scraper if called directly
if (require.main === module) {
  const scraper = new SimpleScraper()
  scraper.run().then(() => {
    console.log('Simple scraper finished')
    process.exit(0)
  }).catch(error => {
    console.error('Simple scraper error:', error)
    process.exit(1)
  })
}

export { SimpleScraper }

