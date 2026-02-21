import { auth } from '@/lib/auth'

export async function POST() {
  try {
    const session = await auth()
    if (!session?.user || !(session.user as any).isModerator) {
      return new Response('Forbidden', { status: 403 })
    }

    // Import and run the scraper
    const { JuiceScraper } = await import('../../../../scraper/index')
    const scraper = new JuiceScraper()
    
    // Run scraper in background
    scraper.run().catch(console.error)
    
    return Response.json({ 
      message: 'Scraper started successfully',
      status: 'running'
    })
  } catch (error) {
    console.error('Error starting scraper:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
