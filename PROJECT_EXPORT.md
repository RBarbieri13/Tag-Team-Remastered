# TagTeam Knowledge Hub - Project Export
**Export Date:** July 13, 2025  
**Version:** 1.0.0  
**Export Type:** Complete Project State

## Project Overview

TagTeam Knowledge Hub is a sophisticated AI-powered knowledge management platform featuring:
- Intelligent content categorization using OpenAI GPT-4o
- Interactive knowledge graph visualization with Cytoscape.js
- Hybrid PostgreSQL + Neo4j database architecture
- Professional data grid with AG Grid
- Multi-view interface (Grid, AI News, ML Recommendations, Knowledge Graph)
- Real-time WebSocket updates

## Architecture Summary

### Frontend Stack
- **Framework:** React 18 with TypeScript
- **Build Tool:** Vite with Hot Module Replacement
- **Routing:** Wouter (lightweight React router)
- **State Management:** TanStack Query (React Query v5)
- **Styling:** Tailwind CSS with shadcn/ui components
- **Data Grid:** AG Grid Community Edition
- **Graph Visualization:** Cytoscape.js
- **Icons:** Heroicons and Lucide React

### Backend Stack
- **Runtime:** Node.js with Express.js
- **Language:** TypeScript
- **Primary Database:** PostgreSQL with Drizzle ORM
- **Graph Database:** Neo4j (with graceful fallback)
- **AI Integration:** OpenAI GPT-4o
- **Content Processing:** Cheerio, Mammoth, PDF-Parse, Tesseract.js

## Database Schema

### PostgreSQL Tables

#### knowledge_items
```sql
CREATE TABLE knowledge_items (
  id SERIAL PRIMARY KEY,
  url TEXT UNIQUE NOT NULL,
  name TEXT,
  category TEXT,
  sub_category TEXT,
  date_added TIMESTAMP DEFAULT NOW(),
  tags JSONB,
  description TEXT,
  company TEXT,
  status TEXT DEFAULT 'Active',
  favorite BOOLEAN DEFAULT FALSE,
  rating INTEGER DEFAULT 0,
  embedding JSONB
);
```

#### users
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### youtube_videos
```sql
CREATE TABLE youtube_videos (
  id SERIAL PRIMARY KEY,
  url TEXT UNIQUE NOT NULL,
  title TEXT,
  description TEXT,
  transcript TEXT,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### news_articles
```sql
CREATE TABLE news_articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT UNIQUE NOT NULL,
  content TEXT,
  summary TEXT,
  published_at TIMESTAMP,
  source TEXT,
  category TEXT,
  sentiment_score REAL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### trending_tools
```sql
CREATE TABLE trending_tools (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  url TEXT,
  category TEXT,
  popularity_score INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Neo4j Graph Schema

#### Node Types
- **KnowledgeItem**: Individual knowledge entries
- **Category**: Content categories
- **Company**: Organizations/creators
- **Tag**: Content tags
- **ToolFunction**: Functional capabilities

#### Relationship Types
- **IS_A**: Category membership
- **HAS_SUBCATEGORY**: Hierarchical categories
- **CREATED_BY**: Creator relationships
- **HAS_TAG**: Tag associations
- **PERFORMS_FUNCTION**: Functional relationships
- **SIMILAR_TO**: Semantic similarity

## API Endpoints

### Knowledge Items
- `GET /api/knowledge-items` - Get all knowledge items
- `POST /api/knowledge-items` - Create new knowledge item
- `PUT /api/knowledge-items/:id` - Update knowledge item
- `DELETE /api/knowledge-items/:id` - Delete knowledge item
- `GET /api/knowledge-items/stats` - Get item statistics
- `GET /api/knowledge-items/search` - Search knowledge items

### Graph Database
- `GET /api/graph-data` - Get graph data for visualization
- `GET /api/graph-stats` - Get graph statistics
- `POST /api/knowledge-items/:id/generate-map` - Generate knowledge map

### AI Features
- `POST /api/categorize` - AI categorization
- `POST /api/recommendations/personalized` - ML recommendations
- `POST /api/semantic-search` - Semantic search

### Content Processing
- `POST /api/youtube/summarize` - YouTube video summarization
- `POST /api/bookmarks/import` - Import bookmarks
- `POST /api/content/parse` - Parse various content types

## Frontend Components

### Core Components
- `App.tsx` - Main application with routing
- `KnowledgeBase.tsx` - Main knowledge base page
- `TopNavigation.tsx` - Top navigation bar
- `EnhancedSidebar.tsx` - Collapsible sidebar
- `DenseKnowledgeTable.tsx` - Main data table
- `KnowledgeGraphView.tsx` - Graph visualization
- `AddKnowledgeModal.tsx` - Add item modal
- `MLRecommendations.tsx` - AI recommendations
- `ToolNews.tsx` - News aggregation

### UI Components (shadcn/ui)
- Button, Input, Select, Dialog, Card, Badge
- Form, Table, Tooltip, Toast
- Accordion, Tabs, Progress, Slider

## Key Features Implemented

### 1. Knowledge Management
- ✅ CRUD operations for knowledge items
- ✅ Favorites and rating system
- ✅ Status tracking (Active, Pending, Archived)
- ✅ Category and tag management
- ✅ Bulk operations and selection

### 2. AI Integration
- ✅ OpenAI GPT-4o content categorization
- ✅ Automatic tag generation
- ✅ Smart descriptions
- ✅ Sentiment analysis
- ✅ Personalized recommendations

### 3. Data Visualization
- ✅ Professional AG Grid table
- ✅ Interactive Cytoscape.js graph
- ✅ Multiple layout options (Force, Hierarchy, Circle, Grid)
- ✅ Node styling by type
- ✅ Zoom and pan controls
- ✅ Real-time statistics

### 4. Content Processing
- ✅ PDF document parsing
- ✅ Word document processing
- ✅ Image OCR with Tesseract.js
- ✅ YouTube transcript extraction
- ✅ Web content scraping
- ✅ Bookmark import

### 5. User Interface
- ✅ Responsive design
- ✅ Multi-view interface
- ✅ Professional styling
- ✅ Interactive components
- ✅ Real-time updates

## Dependencies

### Production Dependencies
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "express": "^4.18.2",
  "drizzle-orm": "^0.29.0",
  "ag-grid-react": "^31.0.0",
  "cytoscape": "^3.26.0",
  "@tanstack/react-query": "^5.0.0",
  "openai": "^4.20.0",
  "neo4j-driver": "^5.15.0",
  "cheerio": "^1.0.0",
  "mammoth": "^1.6.0",
  "pdf-parse": "^1.1.1",
  "tesseract.js": "^5.0.0",
  "tailwindcss": "^3.3.0",
  "lucide-react": "^0.263.1",
  "@heroicons/react": "^2.0.18"
}
```

### Development Dependencies
```json
{
  "typescript": "^5.0.0",
  "vite": "^5.0.0",
  "@vitejs/plugin-react": "^4.0.0",
  "drizzle-kit": "^0.20.0",
  "autoprefixer": "^10.4.0",
  "postcss": "^8.4.0",
  "@types/react": "^18.2.0",
  "@types/node": "^20.0.0"
}
```

## File Structure

```
/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                     # shadcn/ui components
│   │   │   ├── top-navigation.tsx      # Main navigation
│   │   │   ├── dense-knowledge-table.tsx # AG Grid table
│   │   │   ├── knowledge-graph-view.tsx  # Cytoscape visualization
│   │   │   ├── enhanced-sidebar.tsx    # Collapsible sidebar
│   │   │   ├── add-knowledge-modal.tsx # Add item modal
│   │   │   ├── ml-recommendations.tsx  # AI recommendations
│   │   │   └── tool-news.tsx          # News aggregation
│   │   ├── pages/
│   │   │   ├── knowledge-base.tsx      # Main page
│   │   │   ├── semantic-search.tsx     # Search page
│   │   │   └── youtube-summarizer.tsx  # YouTube tools
│   │   ├── hooks/
│   │   │   ├── use-websocket.ts        # WebSocket hook
│   │   │   └── use-toast.ts           # Toast notifications
│   │   ├── lib/
│   │   │   └── queryClient.ts         # React Query config
│   │   ├── App.tsx                    # Main app component
│   │   └── main.tsx                   # Entry point
│   └── index.html
├── server/
│   ├── services/
│   │   ├── aiCategorizationService.ts  # OpenAI integration
│   │   ├── knowledgeGraphService.ts    # Neo4j operations
│   │   ├── contentParsingService.ts    # Content processing
│   │   └── bookmarkImportService.ts    # Bookmark import
│   ├── routes.ts                      # API routes
│   ├── storage.ts                     # Database interface
│   ├── neo4j.ts                       # Neo4j connection
│   └── index.ts                       # Server entry point
├── shared/
│   └── schema.ts                      # Database schema & types
├── package.json
├── drizzle.config.ts
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

## Environment Variables

```env
DATABASE_URL=postgresql://username:password@localhost:5432/knowledge_hub
OPENAI_API_KEY=sk-...
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password
NODE_ENV=development
```

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Setup
```bash
# Push schema to PostgreSQL
npm run db:push

# Optional: Setup Neo4j
# Install Neo4j Desktop or use cloud instance
# Configure connection in .env
```

### 3. Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Add your API keys:
# - OpenAI API key
# - Database URLs
# - Neo4j credentials (optional)
```

### 4. Development Server
```bash
npm run dev
```

### 5. Production Build
```bash
npm run build
```

## Recent Changes & Current Status

### Latest Updates (July 13, 2025)
- ✅ Implemented Cytoscape.js knowledge graph visualization
- ✅ Added Neo4j graph database integration with graceful fallback
- ✅ Enhanced AI categorization to populate both PostgreSQL and Neo4j
- ✅ Created interactive graph with multiple layout options
- ✅ Added graph statistics and node information panels
- ✅ Integrated graph view into main navigation system

### Current Status
- **Database:** PostgreSQL fully functional, Neo4j optional
- **AI Features:** OpenAI GPT-4o integration working
- **Frontend:** All views operational (Grid, News, Recommendations, Graph)
- **Graph Visualization:** Fully implemented with sample data fallback
- **Content Processing:** Multiple format support implemented

### Known Limitations
- Neo4j connection requires separate setup
- Vector search capabilities planned but not fully implemented
- WebSocket real-time updates implemented but not extensively tested
- Some advanced AI features may require additional API quotas

## Deployment Options

### 1. Replit Deployment
- Native Replit deployment available
- Automatic SSL and domain
- Environment variable support

### 2. Cloud Platforms
- Vercel/Netlify (frontend)
- Railway/Render (full-stack)
- AWS/GCP/Azure (enterprise)

### 3. Self-Hosted
- Docker containerization ready
- PostgreSQL + optional Neo4j
- Nginx reverse proxy recommended

## Support & Maintenance

### Monitoring
- Database performance metrics
- API response times
- Error tracking and logging
- User activity analytics

### Backup Strategy
- Daily PostgreSQL backups
- Code repository versioning
- Environment configuration backups
- Graph database snapshots (if using Neo4j)

---

**End of Export**  
This export represents the complete current state of the TagTeam Knowledge Hub project as of July 13, 2025. All major features are implemented and functional, with the knowledge graph visualization being the most recent addition.