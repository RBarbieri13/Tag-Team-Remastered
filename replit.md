# TagTeam Knowledge Hub - Replit.md

## Overview

The TagTeam Knowledge Hub is a comprehensive, AI-powered knowledge management platform designed to transform content discovery through advanced AI-driven analysis and personalized learning experiences. The application serves as an intelligent content discovery, analysis, and organization system built with modern web technologies.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern React features
- **Build Tool**: Vite for fast development and optimized builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query v5) for server state management and caching
- **Styling**: Tailwind CSS with custom design system and shadcn/ui components
- **Data Grid**: AG Grid Community for enterprise-grade data tables with advanced features
- **Icons**: Heroicons and Lucide React for consistent iconography

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript for type safety across the stack
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Real-time Communication**: WebSocket connections for live updates
- **Content Processing**: Cheerio for web scraping and content extraction

### AI Integration Layer
- **Primary AI Service**: OpenAI GPT-4o for content analysis and categorization
- **Vector Search**: In-memory vector storage for semantic similarity matching
- **Content Analysis**: Automatic categorization with 30+ granular categories
- **Smart Tagging**: AI-generated tags for enhanced discoverability

## Key Components

### Knowledge Management System
- **CRUD Operations**: Complete Create, Read, Update, Delete functionality for knowledge items
- **AI-Powered Categorization**: Automatic content analysis and categorization using OpenAI
- **Semantic Search**: Vector-based content similarity matching with embeddings
- **Bulk Operations**: Multi-select functionality with contextual batch actions

### Data Visualization
- **Professional Data Grid**: AG Grid integration with hover actions and kebab menus
- **Visual Hierarchy**: Enhanced readability with zebra striping and typography
- **Knowledge Web**: Interactive force-directed graph for visualizing content relationships
- **Mind Mapping**: Hierarchical outline generation from content

### Content Processing Pipeline
- **Multi-format Support**: PDF, DOCX, CSV, text, and web content parsing
- **Web Scraping**: Automated content extraction from URLs
- **YouTube Integration**: Video transcript extraction and summarization (placeholder)
- **Bookmark Import**: HTML bookmark file parsing and import functionality

## Data Flow

### Content Ingestion
1. User submits URL or content through various input methods
2. Content parsing service extracts text and metadata
3. OpenAI analyzes content for categorization and tagging
4. Vector embeddings generated for semantic search
5. Processed content stored in PostgreSQL with full metadata

### Real-time Updates
1. WebSocket connections established on client connection
2. Server broadcasts updates for content processing status
3. Client receives real-time notifications for completed operations
4. UI updates automatically without page refresh

### Search and Discovery
1. User queries processed through multiple search methods
2. Traditional text search using database LIKE operations
3. Semantic search using vector similarity matching
4. Results ranked by relevance and user preferences

## External Dependencies

### Required Services
- **OpenAI API**: GPT-4o model for content analysis and AI features
- **PostgreSQL Database**: Primary data storage (automatically configured in Replit)

### Optional Integrations
- **News API**: For news aggregation features
- **GitHub API**: For development tool metrics
- **YouTube API**: For video content processing (placeholder)

### NPM Packages
- Core: React, TypeScript, Express, Drizzle ORM
- UI: Tailwind CSS, Radix UI, shadcn/ui, AG Grid
- AI: OpenAI SDK, vector processing utilities
- Utilities: Cheerio, Mammoth, CSV parser, date-fns

## Deployment Strategy

### Development Environment
- **Replit Configuration**: Configured with Node.js 20, PostgreSQL 16, and web modules
- **Hot Reload**: Vite development server with HMR for rapid development
- **Environment Variables**: Comprehensive configuration through .env files
- **Database Migrations**: Drizzle Kit for schema management

### Production Deployment
- **Build Process**: Vite production build with optimized assets
- **Server Configuration**: Express server with production optimizations
- **Database**: PostgreSQL with connection pooling using Neon serverless
- **Static Assets**: Served through Express with proper caching headers

### Scaling Considerations
- **Database**: Prepared for PostgreSQL scaling with proper indexing
- **Vector Search**: In-memory storage can be upgraded to dedicated vector databases
- **AI Services**: Rate limiting and caching for OpenAI API calls
- **WebSocket**: Horizontal scaling considerations for real-time features

## Changelog

```
Changelog:
- June 24, 2025. Initial setup
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```