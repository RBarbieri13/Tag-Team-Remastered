# Deployment Guide

## GitHub Repository Setup

### 1. Initialize Git Repository
```bash
git init
git add .
git commit -m "Initial commit: TagTeam Knowledge Hub with AI categorization"
```

### 2. Create GitHub Repository
1. Go to [GitHub](https://github.com) and create a new repository
2. Name it `tagteam-knowledge-hub`
3. Add description: "AI-powered knowledge management platform with granular categorization"
4. Set to Public or Private as desired
5. Don't initialize with README (we already have one)

### 3. Connect and Push
```bash
git remote add origin https://github.com/yourusername/tagteam-knowledge-hub.git
git branch -M main
git push -u origin main
```

## Environment Configuration

### Required Environment Variables
Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: Your OpenAI API key for AI features
- Other database credentials as needed

## Local Development Setup

### Prerequisites
- Node.js 18 or higher
- PostgreSQL database
- OpenAI API key

### Installation Steps
1. Clone repository
2. Install dependencies: `npm install`
3. Configure environment variables
4. Setup database: `npm run db:push`
5. Start development: `npm run dev`

## Production Deployment Options

### Option 1: Vercel (Recommended for Frontend)
1. Connect GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on git push

### Option 2: Railway/Render (Full-stack)
1. Connect GitHub repository
2. Configure environment variables
3. Set build command: `npm run build`
4. Set start command: `npm start`

### Option 3: Self-hosted
1. Clone repository on server
2. Configure environment variables
3. Install dependencies and build
4. Use PM2 or similar for process management

## Database Migration

### From Development to Production
1. Export development data if needed
2. Run `npm run db:push` on production
3. Import data using provided scripts

### Category Migration
Use the "Fix Categories" button in the application to migrate from broad categories to the granular 30-category system.

## Features Included in This Version

### Core Features
- AI-powered content categorization (30 granular categories)
- Professional data grid with hover actions
- Vector-based semantic search
- Real-time WebSocket updates
- Bookmark import functionality

### UI/UX Enhancements
- Blue-tinted sidebar with responsive design
- Hover-to-show actions reducing visual clutter
- Zebra striping for better readability
- Enhanced visual hierarchy
- Reset filters functionality

### Technical Architecture
- React + TypeScript frontend
- Express.js + PostgreSQL backend
- OpenAI integration for AI features
- Tailwind CSS + shadcn/ui components