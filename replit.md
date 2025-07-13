# TagTeam Knowledge Hub

## Overview

TagTeam Knowledge Hub is a sophisticated, AI-powered knowledge management platform designed to transform content discovery through advanced AI-driven analysis and personalized learning experiences. The application serves as an intelligent, interconnected knowledge base with automatic content categorization, semantic search capabilities, and professional-grade data visualization.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with Hot Module Replacement (HMR)
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query v5) for server state
- **Styling**: Tailwind CSS with custom design system
- **UI Components**: Radix UI primitives with shadcn/ui components
- **Data Grid**: AG Grid Community for enterprise-grade table functionality
- **Icons**: Heroicons and Lucide React

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: OpenAI GPT-4o for content analysis and categorization
- **Vector Search**: ChromaDB for semantic similarity (planned)
- **Real-time**: WebSocket connections for live updates
- **Content Processing**: Cheerio for web scraping and HTML parsing

### Database Design
The application uses a PostgreSQL database with the following main schema:

```sql
knowledge_items:
  - id: serial primary key
  - url: text unique not null
  - name: text
  - category: text
  - subCategory: text
  - dateAdded: timestamp default now()
  - tags: jsonb (string array)
  - description: text
  - company: text
  - status: text default 'Active'
  - favorite: boolean default false
  - rating: integer default 0 (5-star rating system)
  - embedding: jsonb (number array for vector search)
```

## Key Components

### Core Features
1. **AI-Powered Content Analysis**: Automatic categorization using OpenAI GPT-4o with 30+ granular categories
2. **Professional Data Grid**: AG Grid integration with hover actions, sorting, filtering, and bulk operations
3. **Knowledge Graph Visualization**: Interactive Cytoscape.js graph with node relationships and layout controls
4. **Neo4j Graph Database**: Hybrid PostgreSQL + Neo4j architecture with graceful fallback
5. **Real-time Updates**: WebSocket integration for live data synchronization
6. **Knowledge Management**: CRUD operations with favorites, ratings, and status tracking
7. **Multi-View Interface**: Grid view, AI news, ML recommendations, and knowledge graph visualization

### Frontend Components
- **enhanced-knowledge-table.tsx**: Main data table with AG Grid integration
- **add-knowledge-modal.tsx**: Form for adding new knowledge items
- **sidebar.tsx**: Navigation with category filtering
- **App.tsx**: Main application with routing and layout

### Backend Services
- **knowledgeService.ts**: Core knowledge management logic
- **openaiService.ts**: OpenAI API integration for content analysis
- **vectorService.ts**: Semantic search with embeddings (planned)
- **routes.ts**: API endpoints and WebSocket handling

## Data Flow

1. **Content Ingestion**: Users submit URLs through the add item modal
2. **AI Processing**: OpenAI GPT-4o analyzes content and extracts metadata (title, category, tags, description)
3. **Database Storage**: Processed content is stored in PostgreSQL with Drizzle ORM
4. **Real-time Updates**: WebSocket connections push updates to connected clients
5. **Display**: AG Grid renders the data with advanced filtering and sorting capabilities

## External Dependencies

### Required APIs
- **OpenAI API**: For content analysis and categorization (GPT-4o model)
- **PostgreSQL**: Primary database for persistent storage

### Optional Integrations
- **News API**: For news aggregation features (planned)
- **GitHub API**: For repository-related content (planned)
- **YouTube API**: For video summarization (planned)

### Development Dependencies
- **Vite**: Frontend build tool and development server
- **Drizzle Kit**: Database migrations and schema management
- **TypeScript**: Type safety across the application
- **Tailwind CSS**: Utility-first styling framework

## Deployment Strategy

### Environment Configuration
The application requires the following environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API key for AI features
- `NODE_ENV`: Environment (development/production)

### Build Process
1. Frontend builds with Vite to `dist/public`
2. Backend builds with esbuild to `dist/`
3. Database migrations run with Drizzle Kit
4. Static files served by Express in production

### Deployment Options
- **Replit**: Primary development platform with automatic deployment
- **Vercel/Netlify**: Frontend deployment with serverless functions
- **Railway/Render**: Full-stack deployment with PostgreSQL
- **Docker**: Containerized deployment for any platform

### Database Considerations
- Uses Drizzle ORM for type-safe database operations
- Migrations managed through Drizzle Kit
- Supports both local development and cloud PostgreSQL instances
- Vector search capabilities prepared for future ChromaDB integration

The application is designed to be modular and extensible, with clear separation between AI services, data management, and user interface components. The architecture supports both rapid development and production scalability.