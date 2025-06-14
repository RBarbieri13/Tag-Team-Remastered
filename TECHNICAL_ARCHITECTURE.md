# TagTeam Knowledge Hub - Technical Architecture

## System Architecture Overview

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App] --> B[Knowledge Base]
        A --> C[Trending Dashboard]
        A --> D[News Aggregator]
        B --> E[AG Grid]
        C --> F[Analytics Charts]
        D --> G[Real-time Updates]
    end
    
    subgraph "API Gateway"
        H[Express.js Server]
        H --> I[Authentication]
        H --> J[Rate Limiting]
        H --> K[WebSocket Handler]
    end
    
    subgraph "Service Layer"
        L[Knowledge Service]
        M[Trending Analytics]
        N[News Aggregation]
        O[AI Categorization]
        P[ML Recommendations]
    end
    
    subgraph "External APIs"
        Q[OpenAI GPT-4o]
        R[News API]
        S[GitHub API]
        T[Hacker News API]
    end
    
    subgraph "Database Layer"
        U[(PostgreSQL)]
        V[Knowledge Items]
        W[Trending Tools]
        X[News Articles]
        Y[User Data]
    end
    
    A --> H
    H --> L
    H --> M
    H --> N
    L --> O
    M --> P
    O --> Q
    N --> R
    M --> S
    N --> T
    L --> U
    M --> U
    N --> U
    U --> V
    U --> W
    U --> X
    U --> Y
```

## Data Flow Architecture

### Knowledge Item Processing Flow
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AIService
    participant Database
    participant OpenAI
    
    User->>Frontend: Add URL
    Frontend->>API: POST /api/knowledge-items
    API->>AIService: Analyze content
    AIService->>OpenAI: Extract & categorize
    OpenAI-->>AIService: Analysis results
    AIService->>Database: Store with embeddings
    Database-->>API: Confirmation
    API-->>Frontend: Success response
    Frontend-->>User: Item added notification
```

### Trending Analytics Flow
```mermaid
sequenceDiagram
    participant Scheduler
    participant TrendingService
    participant GitHubAPI
    participant NewsAPI
    participant Database
    participant Frontend
    
    Scheduler->>TrendingService: Trigger update
    TrendingService->>GitHubAPI: Fetch stars/activity
    TrendingService->>NewsAPI: Get mention data
    TrendingService->>Database: Update metrics
    TrendingService->>Database: Calculate scores
    Database-->>Frontend: Real-time updates
    Frontend-->>Frontend: Refresh dashboard
```

## Component Hierarchy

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

## Database Schema Relationships

```mermaid
erDiagram
    KNOWLEDGE_ITEMS ||--o{ CATEGORIES : belongs_to
    KNOWLEDGE_ITEMS ||--o{ TAGS : has_many
    TRENDING_TOOLS ||--o{ TRENDING_METRICS : has_many
    TRENDING_TOOLS ||--o{ SOCIAL_MENTIONS : has_many
    NEWS_SOURCES ||--o{ NEWS_ARTICLES : publishes
    NEWS_ARTICLES ||--o{ NEWS_ARTICLE_TAGS : has_many
    NEWS_CATEGORIES ||--o{ NEWS_ARTICLES : categorizes
    USERS ||--o{ KNOWLEDGE_ITEMS : owns
    USERS ||--o{ NEWSLETTER_SUBSCRIPTIONS : subscribes_to
    
    KNOWLEDGE_ITEMS {
        int id PK
        string url UK
        string name
        text description
        string category
        string sub_category
        string company
        string[] tags
        string status
        boolean favorite
        text notes
        int rating
        vector embedding
        timestamp created_at
        timestamp updated_at
    }
    
    TRENDING_TOOLS {
        int id PK
        string name
        text description
        string category
        string website
        string github_url
        int trending_score
        decimal growth_rate
        int monthly_visits
        int github_stars
        int sentiment
        string funding
        int team_size
        string[] use_cases
        timestamp last_updated
    }
    
    NEWS_ARTICLES {
        int id PK
        string title
        text content
        text summary
        string url UK
        string author
        int source_id FK
        timestamp published_at
        int impact_score
        string sentiment
        string category
        string[] tags
        int reading_time
        timestamp created_at
    }
```

## API Architecture

### RESTful API Design

```yaml
# Knowledge Management API
/api/knowledge-items:
  GET:
    description: Retrieve knowledge items with filtering
    parameters:
      - category: string
      - status: string
      - search: string
      - limit: integer
      - offset: integer
    responses:
      200: Array of KnowledgeItem objects
      
  POST:
    description: Create new knowledge item
    body: CreateKnowledgeItemRequest
    responses:
      201: Created KnowledgeItem
      400: Validation error
      500: Server error

/api/trending/tools:
  GET:
    description: Get trending AI tools
    parameters:
      - category: string
      - sort: string (score|growth|stars)
      - limit: integer
    responses:
      200: Array of TrendingTool objects

/api/news/articles:
  GET:
    description: Get news articles
    parameters:
      - category: string
      - source: string
      - since: timestamp
    responses:
      200: Array of NewsArticle objects
```

### WebSocket Events

```typescript
// Client -> Server Events
interface ClientEvents {
  'subscribe': { room: string };
  'unsubscribe': { room: string };
  'knowledge-item-update': { id: number; updates: Partial<KnowledgeItem> };
}

// Server -> Client Events
interface ServerEvents {
  'knowledge-item-created': KnowledgeItem;
  'knowledge-item-updated': KnowledgeItem;
  'trending-data-updated': TrendingTool[];
  'news-article-published': NewsArticle;
  'system-notification': { message: string; type: 'info' | 'warning' | 'error' };
}
```

## AI Integration Architecture

### OpenAI Service Pipeline

```mermaid
flowchart LR
    A[Raw Content] --> B[Content Extraction]
    B --> C[Preprocessing]
    C --> D[OpenAI API Call]
    D --> E[Response Parsing]
    E --> F[Validation]
    F --> G[Post-processing]
    G --> H[Database Storage]
    
    subgraph "AI Analysis Types"
        I[Categorization]
        J[Summarization]
        K[Tag Generation]
        L[Sentiment Analysis]
    end
    
    D --> I
    D --> J
    D --> K
    D --> L
```

### AI Service Configuration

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

## Performance Architecture

### Caching Strategy

```mermaid
graph TB
    A[Client Request] --> B{Cache Check}
    B -->|Hit| C[Return Cached Data]
    B -->|Miss| D[Database Query]
    D --> E[Update Cache]
    E --> F[Return Data]
    
    subgraph "Cache Layers"
        G[Browser Cache]
        H[CDN Cache]
        I[Application Cache]
        J[Database Query Cache]
    end
    
    subgraph "Cache Policies"
        K[Static Assets: 1 year]
        L[API Responses: 5 minutes]
        M[User Data: No cache]
        N[Public Data: 1 hour]
    end
```

### Database Optimization

```sql
-- Performance Indexes
CREATE INDEX CONCURRENTLY idx_knowledge_items_composite 
ON knowledge_items(category, status, created_at DESC);

CREATE INDEX CONCURRENTLY idx_trending_tools_score_category 
ON trending_tools(trending_score DESC, category);

CREATE INDEX CONCURRENTLY idx_news_articles_published_category 
ON news_articles(published_at DESC, category);

-- Full-text search indexes
CREATE INDEX CONCURRENTLY idx_knowledge_items_search 
ON knowledge_items USING gin(to_tsvector('english', name || ' ' || description));

-- Partial indexes for active items
CREATE INDEX CONCURRENTLY idx_knowledge_items_active 
ON knowledge_items(created_at DESC) WHERE status = 'Active';
```

## Security Architecture

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant AuthService
    participant Database
    participant Session
    
    User->>Frontend: Login credentials
    Frontend->>AuthService: Authenticate
    AuthService->>Database: Verify user
    Database-->>AuthService: User data
    AuthService->>Session: Create session
    Session-->>AuthService: Session ID
    AuthService-->>Frontend: Auth token
    Frontend-->>User: Login success
```

### Data Protection Measures

```typescript
interface SecurityConfig {
  authentication: {
    sessionTimeout: '24h';
    tokenRotation: true;
    multiFactorAuth: false; // Future enhancement
  };
  
  dataProtection: {
    encryption: 'AES-256';
    saltRounds: 12;
    apiKeyEncryption: true;
  };
  
  rateLimiting: {
    windowMs: 15 * 60 * 1000; // 15 minutes
    maxRequests: 100;
    skipSuccessfulRequests: false;
  };
  
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5000'];
    credentials: true;
  };
}
```

## Deployment Architecture

### Production Environment

```yaml
# Docker Compose Configuration (Future)
version: '3.8'
services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - postgres
      - redis
  
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: knowledge_hub
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

### Replit Deployment Configuration

```yaml
# .replit configuration
run: "npm run dev"
hidden: [".config", "package-lock.json"]

[nix]
channel = "stable-22_11"

[deployment]
run: ["npm", "start"]
deploymentTarget = "cloudrun"

[env]
NODE_ENV = "production"
PORT = "5000"
```

## Monitoring and Observability

### Key Metrics Dashboard

```typescript
interface SystemMetrics {
  performance: {
    apiResponseTime: number;
    databaseQueryTime: number;
    aiServiceLatency: number;
    errorRate: number;
  };
  
  business: {
    knowledgeItemsAdded: number;
    newsArticlesProcessed: number;
    aiAnalysisRequests: number;
    userEngagement: number;
  };
  
  system: {
    memoryUsage: number;
    cpuUtilization: number;
    diskSpace: number;
    activeConnections: number;
  };
}
```

### Error Handling Strategy

```typescript
class ErrorHandler {
  static handleAPIError(error: Error, context: string): void {
    // Log error with context
    console.error(`[${context}] ${error.message}`, {
      stack: error.stack,
      timestamp: new Date().toISOString(),
      context
    });
    
    // Send to monitoring service (future)
    // this.sendToMonitoring(error, context);
  }
  
  static handleAIServiceError(error: Error): AIServiceResponse {
    // Graceful degradation for AI services
    return {
      success: false,
      fallbackUsed: true,
      message: 'AI service temporarily unavailable'
    };
  }
}
```

This technical architecture documentation provides the detailed system design and implementation patterns that external developers need to understand the application's structure and add new features effectively.