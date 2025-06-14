# TagTeam Knowledge Hub - Setup Guide

## Quick Start

### Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ (or use Replit's managed database)
- OpenAI API key
- News API key (optional but recommended)

### 1-Minute Setup
```bash
# Clone and install
git clone <repository-url>
cd tagteam-knowledge-hub
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Initialize database
npm run db:push

# Start development server
npm run dev
```

## Environment Configuration

### Required Environment Variables
```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/knowledge_hub

# AI Services (Required)
OPENAI_API_KEY=sk-proj-...

# News Aggregation (Recommended)
NEWS_API_KEY=...

# Optional External APIs
GITHUB_TOKEN=ghp_...
HACKER_NEWS_API_TOKEN=...
```

### Environment File (.env)
```bash
# Core Configuration
NODE_ENV=development
PORT=5000

# Database Configuration
DATABASE_URL=postgresql://localhost:5432/knowledge_hub

# AI Services
OPENAI_API_KEY=sk-proj-your-key-here

# External APIs
NEWS_API_KEY=your-news-api-key
GITHUB_TOKEN=ghp_your-github-token

# Optional Configuration
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
SESSION_SECRET=your-session-secret
```

## Database Setup

### Local PostgreSQL Setup
```bash
# Install PostgreSQL (macOS)
brew install postgresql
brew services start postgresql

# Create database
createdb knowledge_hub

# Create user (optional)
psql postgres
CREATE USER knowledge_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE knowledge_hub TO knowledge_user;
```

### Database Schema Migration
```bash
# Generate migration files
npm run db:generate

# Apply migrations to database
npm run db:push

# Reset database (development only)
npm run db:reset

# View database in browser
npm run db:studio
```

## API Keys Setup

### OpenAI API Key
1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create new API key
3. Add to environment: `OPENAI_API_KEY=sk-proj-...`

### News API Key
1. Visit [NewsAPI.org](https://newsapi.org/register)
2. Register for free account
3. Get API key from dashboard
4. Add to environment: `NEWS_API_KEY=...`

### GitHub Token (Optional)
1. Go to GitHub Settings > Developer settings > Personal access tokens
2. Generate new token with `public_repo` scope
3. Add to environment: `GITHUB_TOKEN=ghp_...`

## Development Workflow

### Starting Development Server
```bash
# Start full-stack development server
npm run dev

# Frontend only (for debugging)
cd client && npm run dev

# Backend only (for API testing)
cd server && npm run dev
```

### Database Operations
```bash
# View current schema
npm run db:introspect

# Generate types from database
npm run db:generate

# Push schema changes
npm run db:push

# Seed database with sample data
npm run db:seed
```

### Code Quality
```bash
# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Type checking
npm run type-check
```

## Project Structure Deep Dive

### Frontend Structure
```
client/
├── public/              # Static assets
├── src/
│   ├── components/     # React components
│   │   ├── ui/        # Base UI components (Shadcn)
│   │   ├── trending-dashboard.tsx
│   │   ├── enhanced-sidebar.tsx
│   │   └── tool-news.tsx
│   ├── pages/         # Route components
│   ├── lib/           # Utilities
│   ├── hooks/         # Custom hooks
│   └── styles/        # CSS files
└── package.json
```

### Backend Structure
```
server/
├── services/          # Business logic
│   ├── aiCategorizationService.ts
│   ├── newsAggregationService.ts
│   ├── trendingAnalyticsService.ts
│   └── knowledgeService.ts
├── routes.ts          # API endpoints
├── storage.ts         # Database abstraction
├── db.ts             # Database connection
└── index.ts          # Server entry point
```

### Shared Types
```
shared/
└── schema.ts         # Database schema & TypeScript types
```

## Common Development Tasks

### Adding New Feature
1. Define data model in `shared/schema.ts`
2. Update database schema with `npm run db:generate && npm run db:push`
3. Add service logic in `server/services/`
4. Add API routes in `server/routes.ts`
5. Create frontend components in `client/src/components/`
6. Add routing in `client/src/App.tsx`

### Adding New Database Table
```typescript
// 1. Add to shared/schema.ts
export const newTable = pgTable("new_table", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

// 2. Add insert/select schemas
export const insertNewTableSchema = createInsertSchema(newTable);
export type InsertNewTable = z.infer<typeof insertNewTableSchema>;
export type NewTable = typeof newTable.$inferSelect;

// 3. Generate migration
npm run db:generate

// 4. Apply migration
npm run db:push
```

### Adding New API Endpoint
```typescript
// In server/routes.ts
app.get("/api/new-endpoint", async (req, res) => {
  try {
    const data = await someService.getData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Adding New React Component
```typescript
// Create component file
// client/src/components/new-component.tsx
import React from 'react';

interface NewComponentProps {
  data: SomeType[];
  onAction: (id: number) => void;
}

export function NewComponent({ data, onAction }: NewComponentProps) {
  return (
    <div className="p-4">
      {/* Component content */}
    </div>
  );
}

// Add to parent component or router
import { NewComponent } from '@/components/new-component';
```

## Debugging Guide

### Common Issues

#### Database Connection Issues
```bash
# Check PostgreSQL is running
brew services list | grep postgresql

# Test connection
psql $DATABASE_URL

# Reset database if corrupted
npm run db:reset
```

#### API Key Issues
```bash
# Verify OpenAI key
curl -H "Authorization: Bearer $OPENAI_API_KEY" \
  https://api.openai.com/v1/models

# Test News API key
curl "https://newsapi.org/v2/everything?q=AI&apiKey=$NEWS_API_KEY"
```

#### Frontend Build Issues
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check for TypeScript errors
npm run type-check

# Clear Vite cache
rm -rf client/dist client/.vite
```

### Logging Configuration
```typescript
// Add to server/index.ts for debug logging
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`, req.query);
    next();
  });
}
```

### Database Debugging
```sql
-- Check table contents
SELECT * FROM knowledge_items LIMIT 5;
SELECT * FROM trending_tools LIMIT 5;

-- Check indexes
SELECT schemaname, tablename, indexname 
FROM pg_indexes 
WHERE tablename IN ('knowledge_items', 'trending_tools');

-- Performance analysis
EXPLAIN ANALYZE SELECT * FROM knowledge_items WHERE category = 'AI Tools';
```

## Testing Setup

### Unit Testing
```bash
# Install testing dependencies
npm install --save-dev jest @types/jest ts-jest supertest

# Create test configuration
# jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/server', '<rootDir>/shared'],
  testMatch: ['**/__tests__/**/*.test.ts'],
};
```

### Example Test File
```typescript
// server/__tests__/knowledge.test.ts
import { describe, test, expect } from '@jest/globals';
import { categorizeKnowledgeItem } from '../services/aiCategorizationService';

describe('Knowledge Service', () => {
  test('should categorize AI tools correctly', async () => {
    const mockItem = {
      url: 'https://openai.com',
      name: 'OpenAI',
      description: 'AI research company'
    };
    
    const result = await categorizeKnowledgeItem(mockItem);
    expect(result.category).toBe('AI Tools');
    expect(result.confidence).toBeGreaterThan(0.8);
  });
});
```

## Deployment Options

### Replit Deployment (Recommended)
```bash
# Already configured - just click Deploy in Replit
# Environment variables automatically managed
# Database automatically provisioned
# Domain automatically assigned
```

### Docker Deployment
```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

EXPOSE 5000
CMD ["npm", "start"]
```

### Manual Server Deployment
```bash
# Build for production
npm run build

# Set environment variables
export NODE_ENV=production
export DATABASE_URL=postgresql://...
export OPENAI_API_KEY=sk-...

# Start production server
npm start
```

## Monitoring Setup

### Basic Monitoring
```typescript
// Add to server/index.ts
app.use('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});
```

### Error Tracking
```typescript
// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err.message, {
    url: req.url,
    method: req.method,
    stack: err.stack
  });
  
  res.status(500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message
  });
});
```

## Performance Optimization

### Database Optimization
```sql
-- Add essential indexes
CREATE INDEX CONCURRENTLY idx_knowledge_items_category 
ON knowledge_items(category);

CREATE INDEX CONCURRENTLY idx_knowledge_items_status 
ON knowledge_items(status) WHERE status = 'Active';

-- Vacuum and analyze regularly
VACUUM ANALYZE knowledge_items;
VACUUM ANALYZE trending_tools;
```

### Frontend Optimization
```typescript
// Code splitting example
const TrendingDashboard = lazy(() => import('./components/trending-dashboard'));
const ToolNews = lazy(() => import('./components/tool-news'));

// Memoization for expensive components
const MemoizedKnowledgeGrid = memo(KnowledgeGrid);
```

## Security Checklist

### Development Security
- [ ] API keys stored in environment variables
- [ ] Database credentials not in code
- [ ] CORS properly configured
- [ ] Input validation on all endpoints
- [ ] Rate limiting implemented

### Production Security
- [ ] HTTPS enabled
- [ ] Security headers configured
- [ ] Database connection encrypted
- [ ] API keys rotated regularly
- [ ] Error messages don't expose sensitive data

## Troubleshooting

### Common Error Messages

#### "OpenAI API key not found"
```bash
# Check environment variable
echo $OPENAI_API_KEY

# Verify in .env file
grep OPENAI_API_KEY .env
```

#### "Database connection failed"
```bash
# Test database connection
psql $DATABASE_URL

# Check if PostgreSQL is running
pg_isready -h localhost -p 5432
```

#### "Module not found" errors
```bash
# Clear and reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check Node.js version
node --version  # Should be 18+
```

### Getting Help

1. Check the logs: `npm run dev` shows detailed error messages
2. Verify environment variables are set correctly
3. Test database connection independently
4. Validate API keys with direct API calls
5. Check network connectivity for external services

This setup guide provides everything needed to get the TagTeam Knowledge Hub running in any environment, from local development to production deployment.