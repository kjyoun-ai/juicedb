# JuiceReviews - The IMDb of E-Liquids

A vendor-neutral e-juice review platform built with Next.js 14, Prisma, and PostgreSQL.

## Features

- 🍃 **Vendor-Neutral Reviews**: Unbiased user-generated content
- ⭐ **Wilson Score Ranking**: Advanced rating algorithm for fair rankings
- 🔍 **Smart Search**: Find juices by brand, flavor, or tags
- 👥 **Community Driven**: User reputation system and helpful voting
- 🛡️ **Anti-Shill Protection**: One review per user per juice
- 📊 **Comprehensive Data**: PG/VG ratios, nicotine types, device info
- 🕷️ **Automated Scraping**: Populate catalog from major retailers

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Backend**: Next.js API routes, NextAuth.js
- **Database**: PostgreSQL with Prisma ORM
- **Scraping**: Playwright for web scraping
- **Deployment**: Vercel (frontend), Neon (database)

## Quick Start

### 1. Prerequisites

- Node.js 18+ 
- PostgreSQL database (local or cloud)
- Git

### 2. Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd juicereviews

# Install dependencies
npm install

# Copy environment variables
cp env.example .env
```

### 3. Database Setup

#### Option A: Local PostgreSQL with Docker
```bash
# Start PostgreSQL container
docker run --name juicereviews-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=juicereviews \
  -p 5432:5432 \
  -d postgres:16

# Update .env with local connection
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/juicereviews?schema=public"
```

#### Option B: Neon (Free Cloud Database)
1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project
3. Copy the connection string to your `.env` file

### 4. Environment Configuration

Edit `.env` file:
```env
# Database
DATABASE_URL="your-postgresql-connection-string"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-a-secure-random-string"

# Scraper settings
SCRAPER_USER_AGENT="JuiceReviews Bot 1.0"
SCRAPER_RATE_LIMIT_MS=2000
SCRAPER_MAX_RETRIES=3
```

### 5. Database Migration & Seeding

```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed with sample data
npm run prisma:seed
```

### 6. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## Demo Accounts

After seeding, you can use these accounts:

- **Admin**: `admin@juicereviews.com` / `admin123`
- **User**: `test@juicereviews.com` / `test123`

## Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build           # Build for production
npm run start           # Start production server
npm run lint            # Run ESLint

# Database
npm run prisma:generate # Generate Prisma client
npm run prisma:migrate  # Run database migrations
npm run prisma:studio   # Open Prisma Studio
npm run prisma:seed     # Seed database with sample data

# Scraping
npm run scraper         # Run the web scraper
```

## Project Structure

```
juicereviews/
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── api/            # API routes
│   │   ├── brands/         # Brand pages
│   │   ├── juices/         # Juice pages
│   │   └── submit/         # Review submission
│   ├── components/         # React components
│   │   ├── ui/            # shadcn/ui components
│   │   └── Navbar.tsx     # Navigation
│   └── lib/               # Utilities
│       ├── auth.ts        # NextAuth configuration
│       ├── db.ts          # Prisma client
│       ├── validations.ts # Zod schemas
│       └── utils.ts       # Helper functions
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts           # Seed script
├── scraper/
│   └── index.ts          # Web scraper
└── public/               # Static assets
```

## Key Features Explained

### Wilson Score Ranking
Uses the Wilson score interval to rank juices fairly, giving more weight to juices with more reviews while preventing new juices from being buried.

### Anti-Shill Protection
- One review per user per juice
- Rate limiting on review submission
- User reputation system
- Helpful voting system

### Web Scraping
Automated scraper that collects juice data from major retailers:
- Element Vape
- Giant Vapes
- (Extensible to more retailers)

### Responsive Design
Mobile-first design with Tailwind CSS and shadcn/ui components for a modern, accessible interface.

## Deployment

### Vercel Deployment

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production

```env
DATABASE_URL="your-production-database-url"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="your-secure-secret"
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For questions or support, please open an issue on GitHub.
