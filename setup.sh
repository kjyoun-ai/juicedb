#!/bin/bash

echo "🍃 Setting up JuiceReviews..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Copy environment file
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    echo "⚠️  Please edit .env file with your database URL and secrets"
else
    echo "✅ .env file already exists"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run prisma:generate

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your database connection string"
echo "2. Run: npm run prisma:migrate"
echo "3. Run: npm run prisma:seed"
echo "4. Run: npm run dev"
echo ""
echo "Demo accounts after seeding:"
echo "- Admin: admin@juicereviews.com / admin123"
echo "- User: test@juicereviews.com / test123"
echo ""
echo "For database setup options, see README.md"
