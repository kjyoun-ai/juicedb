/**
 * JuiceReviews Catalog Scraper
 *
 * Uses Shopify's public /products.json API — no browser required.
 *
 * Sources:
 *   - ejuicedb.com        US-focused, 5000+ juices, nic strength in variants
 *   - gourmeteliquid.co.uk  UK brands, VG/PG ratio in tags, rich flavor tags
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// ── Types ──────────────────────────────────────────────────────────────────

interface ShopifyVariant {
  title: string
  price: string
  option1: string | null
  option2: string | null
  option3: string | null
  available: boolean
}

interface ShopifyProduct {
  id: number
  title: string
  body_html: string
  vendor: string
  product_type: string
  tags: string[]
  variants: ShopifyVariant[]
}

interface ParsedJuice {
  brand: string
  name: string
  description: string | null
  vgRatio: number | null
  pgRatio: number | null
  nicTypes: string[]
  nicStrengths: number[]
  flavorSummary: string | null
  flavorTags: string[]
}

// ── Flavor tag normalization ───────────────────────────────────────────────

// Canonical flavor tags we support
const FLAVOR_MAP: Record<string, string> = {
  // Fruits
  strawberry: 'Strawberry', blueberry: 'Berry', raspberry: 'Berry',
  blackberry: 'Berry', berry: 'Berry', berries: 'Berry',
  mango: 'Mango', watermelon: 'Watermelon', peach: 'Peach',
  apple: 'Apple', grape: 'Grape', cherry: 'Berry',
  lemon: 'Citrus', lime: 'Citrus', orange: 'Citrus', citrus: 'Citrus',
  pineapple: 'Tropical', coconut: 'Tropical', guava: 'Tropical',
  passionfruit: 'Tropical', passion: 'Tropical', tropical: 'Tropical',
  pomegranate: 'Berry', kiwi: 'Tropical', melon: 'Watermelon',
  dragonfruit: 'Tropical', lychee: 'Tropical', papaya: 'Tropical',
  fruit: 'Fruit', fruits: 'Fruit',
  // Dessert / bakery
  custard: 'Custard', vanilla: 'Vanilla', caramel: 'Caramel',
  chocolate: 'Chocolate', cream: 'Cream', dessert: 'Dessert',
  bakery: 'Bakery', pastry: 'Bakery', cake: 'Bakery',
  cookie: 'Bakery', donut: 'Bakery', waffle: 'Bakery',
  cheesecake: 'Dessert', tart: 'Dessert', pie: 'Dessert',
  'ice cream': 'Dessert', icecream: 'Dessert',
  // Candy / sweet
  candy: 'Candy', bubblegum: 'Candy', gummy: 'Candy',
  'cotton candy': 'Candy', cottoncandy: 'Candy',
  // Cool / mint
  menthol: 'Menthol', mint: 'Mint', spearmint: 'Mint',
  peppermint: 'Mint', cool: 'Menthol', ice: 'Ice',
  // Tobacco
  tobacco: 'Tobacco',
  // Drinks
  coffee: 'Coffee', tea: 'Tea', lemonade: 'Citrus',
  beverage: 'Beverage', drink: 'Beverage', soda: 'Beverage',
  cereal: 'Cereal',
}

// Tags that carry no flavor meaning
const SKIP_TAGS = new Set([
  'flavor', 'vape juice', 'vape', 'e-liquid', 'ejuice', 'not-on-sale',
  'bundle', 'retail-only', 'mix', 'on-sale', 'featured', 'new-arrival',
  'best-seller', 'nicotine salt juice', 'nicotine salt', 'salt nic',
  'freebase', 'sub ohm', 'pod', '30ml', '60ml', '100ml', '120ml',
])

function resolveFlavorTag(raw: string): string | null {
  // Strip "Flavour_" prefix (gourmeteliquid)
  const cleaned = raw.replace(/^flavou?r_/i, '').toLowerCase().trim()
  if (SKIP_TAGS.has(cleaned)) return null
  // Direct lookup
  if (FLAVOR_MAP[cleaned]) return FLAVOR_MAP[cleaned]
  // Partial match: if any key is a substring of the tag
  for (const [key, val] of Object.entries(FLAVOR_MAP)) {
    if (cleaned.includes(key)) return val
  }
  return null
}

// ── Parsers ────────────────────────────────────────────────────────────────

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function parseNicStrengths(variants: ShopifyVariant[]): number[] {
  const found = new Set<number>()
  for (const v of variants) {
    for (const opt of [v.option1, v.option2, v.option3]) {
      if (!opt) continue
      const m = opt.match(/^(\d+(?:\.\d+)?)\s*mg/i)
      if (m) {
        const n = parseFloat(m[1])
        if (n >= 0 && n <= 60) found.add(n)
      }
    }
  }
  return Array.from(found).sort((a, b) => a - b)
}

function parseNicTypes(strengths: number[]): string[] {
  if (strengths.length === 0) return ['freebase']
  const max = Math.max(...strengths)
  if (max >= 25) {
    const hasFreebase = strengths.some(s => s <= 20)
    return hasFreebase ? ['freebase', 'salt'] : ['salt']
  }
  return ['freebase']
}

function parseVgPg(tags: string[]): { vgRatio: number | null; pgRatio: number | null } {
  for (const tag of tags) {
    // "Ratio 70VG"
    const m1 = tag.match(/ratio\s*(\d+)\s*vg/i)
    if (m1) {
      const vg = parseInt(m1[1])
      if (vg >= 50 && vg <= 100) return { vgRatio: vg, pgRatio: 100 - vg }
    }
    // "70VG/30PG" or "70VG 30PG"
    const m2 = tag.match(/(\d+)\s*vg[/\s]+(\d+)\s*pg/i)
    if (m2) {
      return { vgRatio: parseInt(m2[1]), pgRatio: parseInt(m2[2]) }
    }
    // "70/30" inside a tag
    const m3 = tag.match(/^(\d{2})\/(\d{2})$/)
    if (m3 && parseInt(m3[1]) + parseInt(m3[2]) === 100) {
      return { vgRatio: parseInt(m3[1]), pgRatio: parseInt(m3[2]) }
    }
  }
  return { vgRatio: null, pgRatio: null }
}

function parseFlavorTags(tags: string[]): string[] {
  const result = new Set<string>()
  for (const tag of tags) {
    const resolved = resolveFlavorTag(tag)
    if (resolved) result.add(resolved)
  }
  return Array.from(result)
}

function cleanBrandName(vendor: string): string {
  return vendor
    .replace(/\s+e-?liquids?$/i, '')
    .replace(/\s+vapou?rs?$/i, '')
    .replace(/\s+vapes?$/i, '')
    .trim()
}

function cleanJuiceName(title: string, brand: string): string {
  let name = title
    // "Lemon Tart E-Liquid by Dinner Lady"
    .replace(/\s+e-?liquids?\s+by\s+.+$/i, '')
    // "Lemon Tart by Dinner Lady"
    .replace(/\s+by\s+.+$/i, '')
    // Trailing "E-Liquid" or "Nicotine Salt"
    .replace(/\s+e-?liquids?$/i, '')
    .replace(/\s+nicotine\s+salts?$/i, '')
    .replace(/\s+salt\s+nic$/i, '')
    // Leading "60ml " size prefix
    .replace(/^\d+ml\s+/i, '')
    .trim()

  // Strip brand prefix if title starts with brand name
  const brandLower = brand.toLowerCase()
  if (name.toLowerCase().startsWith(brandLower + ' ')) {
    name = name.slice(brand.length).trim()
  }

  return name
}

function buildFlavorSummary(flavorTags: string[], description: string | null): string | null {
  if (flavorTags.length > 0) return flavorTags.slice(0, 4).join(', ')
  if (description) {
    const first = description.split(/[.!?]/)[0].trim()
    if (first.length >= 10 && first.length <= 180) return first
  }
  return null
}

function isSkippable(product: ShopifyProduct): boolean {
  const t = product.title.toLowerCase()
  const tags = product.tags.map(x => x.toLowerCase())
  return (
    t.includes('bundle') ||
    t.includes('mystery') ||
    t.includes('sample pack') ||
    t.includes('variety pack') ||
    t.includes('collection pack') ||
    t.includes('1000ml') ||
    t.startsWith('240ml') ||
    t.startsWith('300ml') ||
    t.startsWith('180ml') ||
    tags.includes('bundle')
  )
}

function parseProduct(product: ShopifyProduct): ParsedJuice | null {
  if (isSkippable(product)) return null
  if (!product.vendor?.trim()) return null

  const brand = cleanBrandName(product.vendor)
  if (!brand || brand.length < 2) return null

  const name = cleanJuiceName(product.title, brand)
  if (!name || name.length < 2 || name.length > 120) return null

  const description = product.body_html ? stripHtml(product.body_html) : null
  const nicStrengths = parseNicStrengths(product.variants)
  const nicTypes = parseNicTypes(nicStrengths)
  const { vgRatio, pgRatio } = parseVgPg(product.tags)
  const flavorTags = parseFlavorTags(product.tags)
  const flavorSummary = buildFlavorSummary(flavorTags, description)

  return {
    brand,
    name,
    description: description?.slice(0, 2000) ?? null,
    vgRatio,
    pgRatio,
    nicTypes,
    nicStrengths,
    flavorSummary,
    flavorTags,
  }
}

// ── HTTP fetcher ───────────────────────────────────────────────────────────

async function fetchPage(baseUrl: string, page: number): Promise<ShopifyProduct[]> {
  const url = `${baseUrl}?limit=250&page=${page}`
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; JuiceReviewsCatalogBot/1.0)',
        'Accept': 'application/json',
      },
    })
    if (!res.ok) {
      console.warn(`  HTTP ${res.status} at page ${page}`)
      return []
    }
    const data = await res.json() as { products: ShopifyProduct[] }
    return data.products ?? []
  } catch (err) {
    console.error(`  Fetch error page ${page}:`, err)
    return []
  }
}

async function fetchAll(baseUrl: string, maxPages: number): Promise<ShopifyProduct[]> {
  const all: ShopifyProduct[] = []
  for (let page = 1; page <= maxPages; page++) {
    const batch = await fetchPage(baseUrl, page)
    if (batch.length === 0) break
    all.push(...batch)
    process.stdout.write(`\r  Page ${page}: ${all.length} fetched...`)
    await new Promise(r => setTimeout(r, 600)) // polite delay
  }
  process.stdout.write('\n')
  return all
}

// ── DB saving ──────────────────────────────────────────────────────────────

const flavorTagCache = new Map<string, string>() // name → id

async function ensureFlavorTag(name: string): Promise<string> {
  if (flavorTagCache.has(name)) return flavorTagCache.get(name)!
  const tag = await prisma.flavorTag.upsert({
    where: { name },
    update: {},
    create: { name },
  })
  flavorTagCache.set(name, tag.id)
  return tag.id
}

async function saveBatch(juices: ParsedJuice[]): Promise<{ saved: number; skipped: number }> {
  let saved = 0
  let skipped = 0
  const seen = new Set<string>()

  for (const juice of juices) {
    const key = `${juice.brand.toLowerCase()}|||${juice.name.toLowerCase()}`
    if (seen.has(key)) { skipped++; continue }
    seen.add(key)

    try {
      const brand = await prisma.brand.upsert({
        where: { name: juice.brand },
        update: {},
        create: { name: juice.brand },
      })

      const savedJuice = await prisma.juice.upsert({
        where: { brandId_name: { brandId: brand.id, name: juice.name } },
        update: {
          ...(juice.description   && { description:   juice.description }),
          ...(juice.vgRatio       !== null && { vgRatio:   juice.vgRatio }),
          ...(juice.pgRatio       !== null && { pgRatio:   juice.pgRatio }),
          ...(juice.nicStrengths.length > 0 && { nicStrengths: juice.nicStrengths, nicTypes: juice.nicTypes }),
          ...(juice.flavorSummary && { flavorSummary: juice.flavorSummary }),
        },
        create: {
          brandId: brand.id,
          name: juice.name,
          description: juice.description,
          vgRatio: juice.vgRatio,
          pgRatio: juice.pgRatio,
          nicTypes: juice.nicTypes,
          nicStrengths: juice.nicStrengths,
          flavorSummary: juice.flavorSummary,
        },
      })

      for (const tagName of juice.flavorTags) {
        const tagId = await ensureFlavorTag(tagName)
        await prisma.juiceFlavorTag.upsert({
          where: { juiceId_flavorTagId: { juiceId: savedJuice.id, flavorTagId: tagId } },
          update: {},
          create: { juiceId: savedJuice.id, flavorTagId: tagId },
        })
      }

      saved++
    } catch (err: any) {
      if (!err?.message?.includes('Unique constraint')) {
        console.error(`  ✗ [${juice.brand}] ${juice.name}: ${err.message}`)
      }
      skipped++
    }
  }
  return { saved, skipped }
}

// ── Sources ────────────────────────────────────────────────────────────────

const SOURCES = [
  {
    name: 'ejuicedb.com',
    url: 'https://ejuicedb.com/collections/all/products.json',
    maxPages: 25, // ~6250 products max
  },
  {
    name: 'gourmeteliquid.co.uk',
    url: 'https://www.gourmeteliquid.co.uk/collections/all/products.json',
    maxPages: 15, // ~3750 products max
  },
]

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('🧃 JuiceReviews Catalog Scraper')
  console.log('================================\n')

  let grandTotal = 0

  for (const source of SOURCES) {
    console.log(`\n📦 ${source.name}`)

    const raw = await fetchAll(source.url, source.maxPages)
    console.log(`  Fetched ${raw.length} raw products`)

    const parsed = raw.map(parseProduct).filter((p): p is ParsedJuice => p !== null)
    const filteredOut = raw.length - parsed.length
    console.log(`  Parsed ${parsed.length} valid juices, ${filteredOut} filtered (bundles etc.)`)

    const { saved, skipped } = await saveBatch(parsed)
    console.log(`  ✅ Saved ${saved} new/updated, ${skipped} skipped (dupes/errors)`)
    grandTotal += saved
  }

  // DB summary
  const [juiceCount, brandCount, tagCount] = await Promise.all([
    prisma.juice.count(),
    prisma.brand.count(),
    prisma.flavorTag.count(),
  ])

  console.log('\n================================')
  console.log(`✅ Run complete — ${grandTotal} records written`)
  console.log(`📊 DB: ${juiceCount} juices · ${brandCount} brands · ${tagCount} flavor tags`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
