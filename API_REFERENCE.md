# TagTeam Knowledge Hub - API Reference

## Base URL
```
Production: https://your-app.replit.app/api
Development: http://localhost:5000/api
```

## Authentication
Currently, the API uses session-based authentication. Include session cookies with requests.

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

**Example Request:**
```bash
curl -X GET "https://your-app.replit.app/api/knowledge-items?category=AI%20Tools&status=Active&limit=10"
```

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
  ],
  "meta": {
    "total": 173,
    "filtered": 45,
    "page": 1,
    "limit": 10
  }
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

**Example Request:**
```bash
curl -X POST "https://your-app.replit.app/api/knowledge-items" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://anthropic.com",
    "name": "Anthropic",
    "description": "AI safety company"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 174,
    "url": "https://anthropic.com",
    "name": "Anthropic",
    "description": "AI safety company focused on developing safe, beneficial AI systems",
    "category": "AI Tools",
    "subCategory": "AI Research",
    "company": "Anthropic",
    "tags": ["ai", "safety", "research"],
    "status": "Pending",
    "favorite": false,
    "createdAt": "2024-01-21T09:00:00Z"
  }
}
```

### Update Knowledge Item
```http
PUT /api/knowledge-items/:id
```

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "category": "New Category",
  "status": "Active",
  "favorite": true,
  "rating": 4,
  "notes": "Updated notes"
}
```

### Delete Knowledge Item
```http
DELETE /api/knowledge-items/:id
```

### Get Knowledge Item Statistics
```http
GET /api/knowledge-items/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 173,
    "active": 150,
    "pending": 20,
    "archived": 3,
    "favorites": 45,
    "categories": 12,
    "avgRating": 4.2,
    "recentlyAdded": 8
  }
}
```

### Search Knowledge Items
```http
POST /api/knowledge-items/search
```

**Request Body:**
```json
{
  "query": "machine learning",
  "filters": {
    "category": "AI Tools",
    "status": "Active",
    "rating": [4, 5]
  },
  "semantic": true,
  "limit": 20
}
```

## Categories API

### List Categories
```http
GET /api/categories
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "name": "AI Tools",
      "count": 45,
      "subCategories": [
        {
          "name": "LLM Providers",
          "count": 12
        },
        {
          "name": "Image Generation",
          "count": 8
        }
      ]
    },
    {
      "name": "Development Tools",
      "count": 32
    }
  ]
}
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

### Get Trending Statistics
```http
GET /api/trending/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTools": 6,
    "avgTrendingScore": 87,
    "avgGrowthRate": 89.2,
    "lastUpdated": "2024-01-21T12:00:00Z",
    "topCategories": [
      {
        "category": "AI Workflow Automation",
        "count": 2,
        "avgScore": 92
      }
    ]
  }
}
```

### Refresh Trending Data
```http
POST /api/trending/refresh
```

**Response:**
```json
{
  "success": true,
  "data": {
    "toolsProcessed": 6,
    "metricsUpdated": 24,
    "duration": "45.2s",
    "lastRefresh": "2024-01-21T12:00:00Z"
  }
}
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

**Example Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "OpenAI Announces GPT-4 Turbo with 128K Context",
      "summary": "OpenAI has released an updated version of GPT-4 with significantly expanded context window...",
      "url": "https://openai.com/blog/gpt-4-turbo",
      "author": "OpenAI Team",
      "source": {
        "id": 1,
        "name": "OpenAI Blog",
        "type": "official"
      },
      "publishedAt": "2024-01-20T15:30:00Z",
      "impactScore": 95,
      "sentiment": "positive",
      "category": "AI Development",
      "tags": ["gpt-4", "openai", "context-window", "ai"],
      "readingTime": 4,
      "metrics": {
        "socialShares": 1250,
        "comments": 89,
        "views": 45000
      }
    }
  ]
}
```

### Get News Sources
```http
GET /api/news/sources
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "TechCrunch",
      "type": "news",
      "url": "https://techcrunch.com",
      "rssUrl": "https://techcrunch.com/feed/",
      "category": "Technology",
      "active": true,
      "lastFetch": "2024-01-21T10:00:00Z",
      "articlesCount": 156
    }
  ]
}
```

### Refresh News Feeds
```http
POST /api/news/refresh
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sourcesProcessed": 5,
    "articlesFound": 23,
    "articlesAdded": 15,
    "duplicatesSkipped": 8,
    "duration": "12.4s"
  }
}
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

### Summarize Content
```http
POST /api/ai/summarize
```

**Request Body:**
```json
{
  "url": "https://example.com/article",
  "content": "Long article content...",
  "maxLength": 500,
  "style": "professional"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "This article discusses the latest developments in AI technology...",
    "keyPoints": [
      "AI model performance improved by 40%",
      "New training techniques reduce computational costs",
      "Applications in healthcare and finance expanding"
    ],
    "readingTime": 3,
    "sentiment": "positive"
  }
}
```

### Generate Recommendations
```http
POST /api/ai/recommend
```

**Request Body:**
```json
{
  "itemId": 123,
  "limit": 10,
  "includeExplanation": true
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 45,
      "name": "Similar Tool",
      "description": "Related AI tool for similar use cases",
      "similarityScore": 0.87,
      "reason": "Both tools focus on natural language processing and automation",
      "category": "AI Tools",
      "tags": ["nlp", "automation", "ai"]
    }
  ]
}
```

## WebSocket Events

### Connection
```javascript
const ws = new WebSocket('wss://your-app.replit.app');

ws.onopen = () => {
  console.log('Connected to WebSocket');
};
```

### Subscribe to Updates
```javascript
// Subscribe to knowledge items updates
ws.send(JSON.stringify({
  type: 'subscribe',
  room: 'knowledge-items'
}));

// Subscribe to trending updates
ws.send(JSON.stringify({
  type: 'subscribe',
  room: 'trending-tools'
}));
```

### Event Types
```javascript
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch(data.type) {
    case 'knowledge-item-created':
      console.log('New item:', data.payload);
      break;
      
    case 'knowledge-item-updated':
      console.log('Updated item:', data.payload);
      break;
      
    case 'trending-data-updated':
      console.log('Trending data refreshed:', data.payload);
      break;
      
    case 'news-article-published':
      console.log('New article:', data.payload);
      break;
      
    case 'system-notification':
      console.log('System message:', data.payload.message);
      break;
  }
};
```

## Error Codes

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `VALIDATION_ERROR` | Invalid input parameters | 400 |
| `UNAUTHORIZED` | Authentication required | 401 |
| `FORBIDDEN` | Insufficient permissions | 403 |
| `NOT_FOUND` | Resource not found | 404 |
| `CONFLICT` | Resource already exists | 409 |
| `RATE_LIMITED` | Too many requests | 429 |
| `AI_SERVICE_ERROR` | AI service unavailable | 503 |
| `DATABASE_ERROR` | Database operation failed | 500 |
| `EXTERNAL_API_ERROR` | External service error | 502 |

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **AI Services**: 20 requests per minute per user
- **News Refresh**: 5 requests per hour per user
- **Search**: 50 requests per minute per user

Rate limit headers are included in responses:
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 85
X-RateLimit-Reset: 1642781400
```

## SDK Examples

### JavaScript/TypeScript Client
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

### Python Client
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

## Postman Collection

Import this collection to test the API:

```json
{
  "info": {
    "name": "TagTeam Knowledge Hub API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Knowledge Items",
      "item": [
        {
          "name": "Get Knowledge Items",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{baseUrl}}/knowledge-items?category=AI Tools&limit=10",
              "host": ["{{baseUrl}}"],
              "path": ["knowledge-items"],
              "query": [
                {"key": "category", "value": "AI Tools"},
                {"key": "limit", "value": "10"}
              ]
            }
          }
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "baseUrl",
      "value": "https://your-app.replit.app/api"
    }
  ]
}
```

This API reference provides comprehensive documentation for integrating with the TagTeam Knowledge Hub platform, including authentication, endpoint details, error handling, and practical examples in multiple programming languages.