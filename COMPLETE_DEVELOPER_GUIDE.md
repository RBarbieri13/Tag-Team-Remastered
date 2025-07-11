# TagTeam Knowledge Hub - Complete Developer Guide

**Version**: 1.0  
**Last Updated**: January 2025  
**Contact**: Development Team  

---

# Table of Contents

1. [Project Overview](#project-overview)
2. [Quick Start Guide](#quick-start-guide)
3. [Technical Architecture](#technical-architecture)
4. [Database Design](#database-design)
5. [API Reference](#api-reference)
6. [Frontend Architecture](#frontend-architecture)
7. [AI Integration](#ai-integration)
8. [Development Workflow](#development-workflow)
9. [Deployment Guide](#deployment-guide)
10. [Security & Performance](#security--performance)
11. [Troubleshooting](#troubleshooting)

---

# Project Overview

## What is TagTeam Knowledge Hub?

The TagTeam Knowledge Hub is a comprehensive, AI-powered knowledge management platform designed to transform content discovery through advanced AI-driven analysis and personalized learning experiences. The application serves as an intelligent repository for AI tools, development resources, and industry insights with sophisticated trending analytics and news aggregation capabilities.

## Core Value Proposition

- **Intelligent Content Management**: Automatic categorization and analysis of web content using OpenAI GPT-4o
- **Real-time Trending Analytics**: Sophisticated algorithmic ranking of AI tools with authentic data sources
- **News Aggregation**: Multi-source news aggregation with AI-powered analysis and sentiment scoring
- **Personalized Recommendations**: Machine learning-powered content suggestions
- **Enterprise-grade Interface**: Dense data visualization using AG Grid for professional workflows

## Technology Stack

### Frontend
- **React 18**: Modern React with hooks and concurrent features
- **TypeScript**: Type safety and enhanced developer experience
- **Vite**: Fast build tool and development server
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight client-side routing
- **AG Grid Community**: Enterprise-grade data grid for tables
- **Tailwind CSS**: Utility-first CSS framework
- **Shadcn/ui**: High-quality component library
- **Lucide React**: Modern icon library

### Backend
- **Node.js**: JavaScript runtime environment
- **Express.js**: Web application framework
- **TypeScript**: Server-side type safety
- **Drizzle ORM**: Type-safe database operations
- **PostgreSQL**: Primary database
- **WebSocket**: Real-time communication
- **Passport.js**: Authentication middleware

### AI & External APIs
- **OpenAI GPT-4o**: Content analysis and categorization
- **News API**: News aggregation service
- **GitHub API**: Repository metrics and trending data
- **Hacker News API**: Tech news and discussions

---

# Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- PostgreSQL 14+ (or use Replit's managed database)
- OpenAI API key
- News API key (optional but recommended)

## 1-Minute Setup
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

### Complete Environment File (.env)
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

---

# Technical Architecture

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + TypeScript)            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Knowledge Base  │  │ Trending Tools  │  │  AI News     │ │
│  │   AG Grid       │  │   Dashboard     │  │ Aggregator   │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    API Layer (Express.js)                   │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   Knowledge     │  │   Trending      │  │     News     │ │
│  │   Service       │  │   Analytics     │  │ Aggregation  │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    AI Integration Layer                      │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │    OpenAI       │  │   Content       │  │ Recommendation│ │
│  │  Integration    │  │  Analysis       │  │    Engine    │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                  Database Layer (PostgreSQL)                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Knowledge Items │  │ Trending Tools  │  │ News Articles│ │
│  │   Categories    │  │   Metrics       │  │  Sources     │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Design Patterns

- **MVC Architecture**: Clear separation between models (database), views (React components), and controllers (API routes)
- **Service Layer Pattern**: Business logic encapsulated in dedicated service classes
- **Repository Pattern**: Data access abstracted through storage interfaces
- **Observer Pattern**: Real-time updates via WebSocket connections
- **Factory Pattern**: Dynamic component rendering based on data types

## Project Structure

```
project-root/
├── client/                     # Frontend React application
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   ├── ui/           # Shadcn/ui base components
│   │   │   ├── trending-dashboard.tsx
│   │   │   ├── enhanced-sidebar.tsx
│   │   │   └── tool-news.tsx
│   │   ├── pages/            # Route components
│   │   │   ├── knowledge-base.tsx
│   │   │   └── dashboard.tsx
│   │   ├── lib/              # Utility functions
│   │   ├── hooks/            # Custom React hooks
│   │   └── App.tsx           # Main application component
├── server/                    # Backend Express application
│   ├── services/             # Business logic services
│   │   ├── aiCategorizationService.ts
│   │   ├── newsAggregationService.ts
│   │   ├── trendingAnalyticsService.ts
│   │   ├── knowledgeService.ts
│   │   └── mlRecommendationEngine.ts
│   ├── routes.ts             # API endpoint definitions
│   ├── storage.ts            # Database abstraction layer
│   ├── db.ts                 # Database connection
│   └── index.ts              # Server entry point
├── shared/                   # Shared TypeScript definitions
│   └── schema.ts             # Database schema and types
├── package.json              # Dependencies and scripts
├── tailwind.config.ts        # Tailwind configuration
├── vite.config.ts           # Vite build configuration
└── drizzle.config.ts        # Database migration configuration
```

## Component Architecture

```
App
├── Router
│   ├── KnowledgeBase
│   │   ├── EnhancedSidebar
│   │   │   ├── SearchInput
│   │   │   ├── CategoryList
│   │   │   └── QuickAccess
│   │   ├── KnowledgeGrid (AG Grid)
│   │   │   ├── CustomCellRenderers
│   │   │   ├── ActionButtons
│   │   │   └── StatusIndicators
│   │   └── AddItemDialog
│   ├── TrendingDashboard
│   │   ├── StatsHeader
│   │   ├── FilterControls
│   │   ├── TrendingTable (AG Grid)
│   │   │   ├── ScoreCellRenderer
│   │   │   ├── GrowthRateRenderer
│   │   │   ├── MetricsRenderer
│   │   │   └── ActionsCellRenderer
│   │   └── ExportControls
│   └── ToolNews
│       ├── NewsFilters
│       ├── ArticleList
│       │   ├── ArticleCard
│       │   ├── SourceBadge
│       │   └── SentimentIndicator
│       └── RealTimeUpdates
```

---

# Database Design

## Core Tables Schema

### Knowledge Items
```sql
CREATE TABLE knowledge_items (
  id SERIAL PRIMARY KEY,
  url TEXT UNIQUE NOT NULL,
  name TEXT,
  description TEXT,
  category TEXT,
  sub_category TEXT,
  company TEXT,
  tags TEXT[],
  status TEXT DEFAULT 'Pending',
  favorite BOOLEAN DEFAULT false,
  notes TEXT,
  rating INTEGER,
  embedding VECTOR(1536),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Trending Tools
```sql
CREATE TABLE trending_tools (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  website TEXT,
  github_url TEXT,
  trending_score INTEGER DEFAULT 0,
  growth_rate DECIMAL(5,2) DEFAULT 0,
  monthly_visits INTEGER DEFAULT 0,
  github_stars INTEGER,
  sentiment INTEGER DEFAULT 50,
  funding TEXT,
  team_size INTEGER,
  use_cases TEXT[],
  last_updated TIMESTAMP DEFAULT NOW()
);
```

### News Articles
```sql
CREATE TABLE news_articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  summary TEXT,
  url TEXT UNIQUE,
  author TEXT,
  source_id INTEGER REFERENCES news_sources(id),
  published_at TIMESTAMP,
  impact_score INTEGER DEFAULT 0,
  sentiment TEXT DEFAULT 'neutral',
  category TEXT,
  tags TEXT[],
  reading_time INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Analytics Tables

#### Trending Metrics
```sql
CREATE TABLE trending_metrics (
  id SERIAL PRIMARY KEY,
  tool_id INTEGER REFERENCES trending_tools(id),
  metric_type TEXT NOT NULL,
  value DECIMAL,
  recorded_at TIMESTAMP DEFAULT NOW()
);
```

#### Social Mentions
```sql
CREATE TABLE social_mentions (
  id SERIAL PRIMARY KEY,
  tool_id INTEGER REFERENCES trending_tools(id),
  platform TEXT,
  mention_count INTEGER,
  sentiment_score DECIMAL(3,2),
  recorded_at TIMESTAMP DEFAULT NOW()
);
```

## Database Optimization

### Essential Indexes
```sql
-- Performance indexes
CREATE INDEX CONCURRENTLY idx_knowledge_items_category ON knowledge_items(category);
CREATE INDEX CONCURRENTLY idx_knowledge_items_status ON knowledge_items(status);
CREATE INDEX CONCURRENTLY idx_knowledge_items_created_at ON knowledge_items(created_at DESC);
CREATE INDEX CONCURRENTLY idx_trending_tools_score ON trending_tools(trending_score DESC);
CREATE INDEX CONCURRENTLY idx_news_articles_published ON news_articles(published_at DESC);

-- Full-text search indexes
CREATE INDEX CONCURRENTLY idx_knowledge_items_search 
ON knowledge_items USING gin(to_tsvector('english', name || ' ' || description));

-- Partial indexes for active items
CREATE INDEX CONCURRENTLY idx_knowledge_items_active 
ON knowledge_items(created_at DESC) WHERE status = 'Active';
```

---

# API Reference

## Base URL
```
Production: https://your-app.replit.app/api
Development: http://localhost:5000/api
```

## Authentication
Currently uses session-based authentication. Include session cookies with requests.

```http
Cookie: connect.sid=s%3A...
```

## Common Response Format

### Success Response
```json
{
  "success": true,
  "data": {...},
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 50
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input parameters",
    "details": {...}
  }
}
```

## Knowledge Items API

### List Knowledge Items
```http
GET /api/knowledge-items
```

**Query Parameters:**
- `category` (string, optional): Filter by category
- `status` (string, optional): Filter by status (Active, Pending, Archived)
- `search` (string, optional): Search in name and description
- `favorite` (boolean, optional): Filter favorites
- `limit` (number, optional): Number of items per page (default: 50)
- `offset` (number, optional): Skip items for pagination

**Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "url": "https://openai.com",
      "name": "OpenAI",
      "description": "AI research and deployment company",
      "category": "AI Tools",
      "subCategory": "LLM Providers",
      "company": "OpenAI",
      "tags": ["ai", "llm", "gpt", "api"],
      "status": "Active",
      "favorite": true,
      "rating": 5,
      "notes": "Primary AI service provider",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-20T14:15:00Z"
    }
  ]
}
```

### Create Knowledge Item
```http
POST /api/knowledge-items
```

**Request Body:**
```json
{
  "url": "https://example.com",
  "name": "Example Tool",
  "description": "Optional description",
  "category": "AI Tools",
  "notes": "Personal notes"
}
```

### Update Knowledge Item
```http
PUT /api/knowledge-items/:id
```

### Delete Knowledge Item
```http
DELETE /api/knowledge-items/:id
```

## Trending Tools API

### List Trending Tools
```http
GET /api/trending/tools
```

**Query Parameters:**
- `category` (string, optional): Filter by category
- `sort` (string, optional): Sort by score|growth|stars (default: score)
- `order` (string, optional): asc|desc (default: desc)
- `limit` (number, optional): Number of tools (default: 50)

**Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Gumloop",
      "description": "No-code automation platform for AI workflows",
      "category": "AI Workflow Automation",
      "website": "https://gumloop.com",
      "githubUrl": "https://github.com/gumloop/platform",
      "trendingScore": 95,
      "growthRate": 156.7,
      "monthlyVisits": 245000,
      "githubStars": 2400,
      "sentiment": 92,
      "funding": "$12M Series A",
      "teamSize": 25,
      "useCases": ["automation", "ai-workflows", "no-code"],
      "metrics": {
        "trafficGrowth": 156.7,
        "socialMentions": 450,
        "githubActivity": 85,
        "reviewScore": 4.6
      },
      "lastUpdated": "2024-01-21T12:00:00Z"
    }
  ]
}
```

### Refresh Trending Data
```http
POST /api/trending/refresh
```

## News API

### List News Articles
```http
GET /api/news/articles
```

**Query Parameters:**
- `category` (string, optional): Filter by category
- `source` (string, optional): Filter by source
- `since` (ISO date, optional): Articles since date
- `sentiment` (string, optional): positive|negative|neutral
- `limit` (number, optional): Articles per page

### Get News Sources
```http
GET /api/news/sources
```

### Refresh News Feeds
```http
POST /api/news/refresh
```

## AI Services API

### Categorize Content
```http
POST /api/ai/categorize
```

**Request Body:**
```json
{
  "url": "https://example.com",
  "content": "Optional content text",
  "title": "Optional title",
  "description": "Optional description"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "category": "AI Tools",
    "subCategory": "Code Generation",
    "tags": ["ai", "coding", "automation"],
    "confidence": 0.92,
    "reasoning": "Content discusses AI-powered code generation tools and automation",
    "suggestedName": "GitHub Copilot",
    "suggestedDescription": "AI pair programmer that helps write code faster"
  }
}
```

## WebSocket Events

### Connection
```javascript
const ws = new WebSocket('wss://your-app.replit.app');

// Subscribe to updates
ws.send(JSON.stringify({
  type: 'subscribe',
  room: 'knowledge-items'
}));
```

### Event Types
- `knowledge-item-created`: New item added
- `knowledge-item-updated`: Item modified
- `trending-data-updated`: Trending scores refreshed
- `news-article-published`: New article available
- `system-notification`: System messages

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **AI Services**: 20 requests per minute per user
- **News Refresh**: 5 requests per hour per user
- **Search**: 50 requests per minute per user

---

# Frontend Architecture

## Component Structure

### Knowledge Base Component
```typescript
interface KnowledgeBaseProps {
  items: KnowledgeItem[];
  categories: Category[];
  onFilter: (category: string) => void;
  onSearch: (query: string) => void;
}

const KnowledgeBase: React.FC<KnowledgeBaseProps> = ({ 
  items, 
  categories, 
  onFilter, 
  onSearch 
}) => {
  // Component implementation with AG Grid
};
```

### Enhanced Sidebar
```typescript
export function EnhancedSidebar({
  items,
  onCategoryFilter,
  selectedCategory,
  onQuickSearch,
  onAddNew,
  isCollapsed,
  onToggleCollapse,
  width,
  onWidthChange
}: EnhancedSidebarProps) {
  // Clean, minimal navigation interface
}
```

### Trending Dashboard
```typescript
export function TrendingDashboard() {
  // AG Grid with custom cell renderers
  // Real-time data updates
  // Export functionality
}
```

## State Management

The application uses TanStack Query for server state management:

```typescript
// Example query configuration
const { data: knowledgeItems, isLoading } = useQuery({
  queryKey: ['/api/knowledge-items', category, search],
  queryFn: async () => {
    const params = new URLSearchParams({
      category: category || '',
      search: search || ''
    });
    
    const response = await fetch(`/api/knowledge-items?${params}`);
    if (!response.ok) throw new Error('Failed to fetch items');
    return response.json();
  }
});
```

## AG Grid Integration

### Custom Cell Renderers
```typescript
const TrendingScoreCellRenderer = (params: any) => {
  const score = params.value;
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'bg-red-100 text-red-800 border-red-200';
    if (score >= 80) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (score >= 70) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };
  
  return (
    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getScoreColor(score)}`}>
      <TrendingUp className="h-3 w-3 mr-1" />
      {score}
    </div>
  );
};
```

### Column Definitions
```typescript
const columnDefs: ColDef[] = useMemo(() => [
  {
    headerName: 'Tool Name',
    field: 'name',
    width: 280,
    cellRenderer: NameCellRenderer,
    pinned: 'left',
    filter: true,
    sortable: true
  },
  {
    headerName: 'Trending Score',
    field: 'trendingScore',
    width: 130,
    cellRenderer: TrendingScoreCellRenderer,
    sortable: true,
    sort: 'desc'
  }
], []);
```

---

# AI Integration

## OpenAI Integration Architecture

The application leverages OpenAI's GPT-4o model for various AI-powered features:

```typescript
// Content Analysis Service
const analyzeContent = async (content: string): Promise<ContentAnalysis> => {
  const response = await openai.chat.completions.create({
    model: "gpt-4o", // Latest model as of May 2024
    messages: [
      {
        role: "system",
        content: "You are an expert content analyzer. Analyze the provided content and return structured data about its category, tags, and relevance."
      },
      {
        role: "user",
        content: content
      }
    ],
    response_format: { type: "json_object" }
  });
  
  return JSON.parse(response.choices[0].message.content);
};
```

## AI Service Pipeline

1. **Content Extraction**: Fetch and clean web content
2. **Preprocessing**: Prepare content for AI analysis
3. **OpenAI API Call**: Send to GPT-4o for analysis
4. **Response Parsing**: Extract structured data
5. **Validation**: Verify results meet quality standards
6. **Post-processing**: Enhance and format results
7. **Database Storage**: Store with embeddings for similarity search

## AI Services

### 1. Content Categorization Service
- **Purpose**: Automatically categorize and tag content
- **Input**: URL, title, description, content text
- **Output**: Category, subcategory, tags, confidence score
- **Model**: GPT-4o with structured output format

### 2. News Analysis Service
- **Purpose**: Analyze news articles for relevance and impact
- **Input**: Article content, metadata
- **Output**: Summary, impact score, sentiment, categories
- **Features**: Duplicate detection, quality scoring

### 3. Recommendation Engine
- **Purpose**: Generate personalized content recommendations
- **Input**: User preferences, interaction history, content similarity
- **Output**: Ranked list of recommended items
- **Algorithm**: Hybrid collaborative and content-based filtering

## AI Configuration

```typescript
interface AIServiceConfig {
  openai: {
    model: 'gpt-4o';  // Latest model as of May 2024
    maxTokens: 4000;
    temperature: 0.3;
    responseFormat: 'json_object';
  };
  
  categorization: {
    categories: string[];
    confidenceThreshold: 0.7;
    fallbackCategory: 'Other';
  };
  
  summarization: {
    maxLength: 500;
    style: 'professional';
    includeSources: true;
  };
}
```

---

# Development Workflow

## Database Operations
```bash
# View current schema
npm run db:introspect

# Generate types from database
npm run db:generate

# Push schema changes
npm run db:push

# Seed database with sample data
npm run db:seed

# Reset database (development only)
npm run db:reset
```

## Adding New Features

### 1. Adding New Database Table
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

### 2. Adding New API Endpoint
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

### 3. Adding New React Component
```typescript
// Create component file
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
```

## Code Quality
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

---

# Deployment Guide

## Replit Deployment (Recommended)
The application is optimized for Replit deployment:

1. **Automatic Detection**: Replit automatically detects the Node.js project
2. **Environment Secrets**: Configure secrets in Replit dashboard
3. **Database**: PostgreSQL automatically provisioned
4. **Domain**: `.replit.app` domain automatically assigned

## Manual Server Deployment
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

## Docker Deployment
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

EXPOSE 5000
CMD ["npm", "start"]
```

---

# Security & Performance

## Security Measures

### Authentication & Authorization
- Passport.js integration for multiple auth strategies
- Session management with secure cookies
- Role-based access control (future enhancement)

### Data Protection
- Input validation and sanitization
- SQL injection prevention with parameterized queries
- XSS protection with proper output encoding

### API Security
- Rate limiting for API endpoints
- API key management for external services
- CORS configuration for cross-origin requests

## Performance Optimizations

### Frontend Optimizations
- Code splitting with dynamic imports
- Image optimization and lazy loading
- Component memoization for expensive renders
- Virtual scrolling for large datasets (AG Grid)

### Backend Optimizations
- Database query optimization with proper indexing
- Connection pooling for database connections
- Response caching for frequently accessed data
- Batch processing for bulk operations

### Database Performance
```sql
-- Composite indexes for common queries
CREATE INDEX CONCURRENTLY idx_knowledge_items_composite 
ON knowledge_items(category, status, created_at DESC);

-- Vacuum and analyze regularly
VACUUM ANALYZE knowledge_items;
VACUUM ANALYZE trending_tools;
```

---

# Troubleshooting

## Common Issues

### Database Connection Issues
```bash
# Check PostgreSQL is running
brew services list | grep postgresql

# Test connection
psql $DATABASE_URL

# Reset database if corrupted
npm run db:reset
```

### API Key Issues
```bash
# Verify OpenAI key
curl -H "Authorization: Bearer $OPENAI_API_KEY" \
  https://api.openai.com/v1/models

# Test News API key
curl "https://newsapi.org/v2/everything?q=AI&apiKey=$NEWS_API_KEY"
```

### Frontend Build Issues
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check for TypeScript errors
npm run type-check

# Clear Vite cache
rm -rf client/dist client/.vite
```

## Error Messages

### "OpenAI API key not found"
```bash
# Check environment variable
echo $OPENAI_API_KEY

# Verify in .env file
grep OPENAI_API_KEY .env
```

### "Database connection failed"
```bash
# Test database connection
psql $DATABASE_URL

# Check if PostgreSQL is running
pg_isready -h localhost -p 5432
```

### "Module not found" errors
```bash
# Clear and reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check Node.js version
node --version  # Should be 18+
```

## Monitoring and Health Checks

### Basic Health Endpoint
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

### Error Logging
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

---

# SDK Examples

## JavaScript/TypeScript Client
```typescript
class KnowledgeHubAPI {
  private baseURL: string;
  private apiKey?: string;

  constructor(baseURL: string, apiKey?: string) {
    this.baseURL = baseURL;
    this.apiKey = apiKey;
  }

  async getKnowledgeItems(params: {
    category?: string;
    status?: string;
    search?: string;
    limit?: number;
  } = {}): Promise<KnowledgeItem[]> {
    const query = new URLSearchParams(params as any);
    const response = await fetch(`${this.baseURL}/knowledge-items?${query}`, {
      headers: this.getHeaders(),
    });
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    
    const result = await response.json();
    return result.data;
  }

  async createKnowledgeItem(item: CreateKnowledgeItemRequest): Promise<KnowledgeItem> {
    const response = await fetch(`${this.baseURL}/knowledge-items`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(item),
    });
    
    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error.message);
    }
    
    return result.data;
  }

  private getHeaders(): Headers {
    const headers = new Headers({
      'Content-Type': 'application/json',
    });
    
    if (this.apiKey) {
      headers.set('Authorization', `Bearer ${this.apiKey}`);
    }
    
    return headers;
  }
}

// Usage
const api = new KnowledgeHubAPI('https://your-app.replit.app/api');

// Get all AI tools
const aiTools = await api.getKnowledgeItems({ 
  category: 'AI Tools',
  status: 'Active' 
});

// Create new item
const newItem = await api.createKnowledgeItem({
  url: 'https://example.com',
  name: 'Example Tool',
  description: 'A useful AI tool'
});
```

## Python Client
```python
import requests
from typing import Optional, List, Dict, Any

class KnowledgeHubAPI:
    def __init__(self, base_url: str, api_key: Optional[str] = None):
        self.base_url = base_url
        self.session = requests.Session()
        if api_key:
            self.session.headers.update({'Authorization': f'Bearer {api_key}'})
        self.session.headers.update({'Content-Type': 'application/json'})

    def get_knowledge_items(self, **params) -> List[Dict[str, Any]]:
        """Get knowledge items with optional filtering."""
        response = self.session.get(f'{self.base_url}/knowledge-items', params=params)
        response.raise_for_status()
        return response.json()['data']

    def create_knowledge_item(self, item_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new knowledge item."""
        response = self.session.post(f'{self.base_url}/knowledge-items', json=item_data)
        response.raise_for_status()
        return response.json()['data']

    def get_trending_tools(self, **params) -> List[Dict[str, Any]]:
        """Get trending AI tools."""
        response = self.session.get(f'{self.base_url}/trending/tools', params=params)
        response.raise_for_status()
        return response.json()['data']

# Usage
api = KnowledgeHubAPI('https://your-app.replit.app/api')

# Get trending tools
trending = api.get_trending_tools(limit=10, sort='score')

# Create new knowledge item
new_item = api.create_knowledge_item({
    'url': 'https://example.com',
    'name': 'Example Tool',
    'description': 'A useful tool'
})
```

---

# Contributing Guidelines

## Development Standards
- TypeScript strict mode enabled
- ESLint configuration for consistent code style
- Prettier for automatic code formatting
- Conventional commit messages

## Testing Strategy
```typescript
// Example test structure
describe('Knowledge Service', () => {
  test('should categorize content correctly', async () => {
    const result = await categorizeContent(mockContent);
    expect(result.category).toBe('AI Tools');
    expect(result.confidence).toBeGreaterThan(0.8);
  });
});
```

## Future Enhancements
- User authentication and personalization
- Advanced analytics dashboard
- Mobile-responsive design improvements
- Bulk export/import capabilities
- Real-time collaborative features

---

**This comprehensive guide provides everything needed to understand, develop, and extend the TagTeam Knowledge Hub platform. For specific questions or clarifications, refer to the inline code documentation or contact the development team.**