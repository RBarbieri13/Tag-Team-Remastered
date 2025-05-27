# TagTeam Knowledge Hub - Comprehensive Project Documentation

## Project Overview

**TagTeam Knowledge Hub** is a sophisticated, AI-powered knowledge management platform built with modern web technologies. It serves as an intelligent content discovery, analysis, and organization system that transforms how users interact with their digital knowledge base.

### Logo & Branding
- **Logo**: Beautiful overlapping tag design in purple-to-teal gradient
- **Brand Colors**: Purple (#8B5CF6) to Teal (#06B6D4) gradients
- **Typography**: Open Sans font family throughout
- **Design Philosophy**: Clean, professional, modern interface with premium visual elements

## Core Technologies

### Frontend Stack
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **Styling**: Tailwind CSS with custom design system
- **UI Components**: Radix UI primitives with shadcn/ui components
- **Data Grid**: AG Grid Community with custom theming
- **State Management**: TanStack Query (React Query v5) for server state
- **Icons**: Heroicons and Lucide React
- **Build Tool**: Vite with HMR

### Backend Stack
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: OpenAI GPT-4o for content analysis
- **Vector Search**: ChromaDB for semantic similarity
- **Real-time**: WebSocket connections for live updates
- **Content Processing**: Cheerio for web scraping

### Database Schema
```sql
-- Knowledge Items (Main Content Table)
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
  - processingStatus: text default 'pending'

-- YouTube Videos (Specialized Content)
youtube_videos:
  - id: serial primary key
  - url: text unique not null
  - title: text
  - summary: text
  - keywords: jsonb (string array)
  - dateAdded: timestamp default now()
  - knowledgeItemId: integer references knowledge_items(id)

-- Users (Future Authentication)
users:
  - id: serial primary key
  - username: text unique not null
  - password: text not null
```

## Key Features & Functionality

### 1. AI-Powered Content Analysis
- **Automatic Processing**: When users add a URL, the system:
  1. Fetches web content using Cheerio
  2. Analyzes content with OpenAI GPT-4o
  3. Extracts metadata (title, category, tags, company, description)
  4. Generates vector embeddings for semantic search
  5. Stores processed data with real-time WebSocket updates

### 2. Professional Data Grid (AG Grid)
- **Custom Theme**: TagTeam-branded with purple/teal accents
- **Typography**: Open Sans font, 14px base size
- **Layout**: Standardized 50px row heights, no text wrapping
- **Columns**:
  - Rating: Interactive 5-star system
  - Name & URL: Clickable links with company branding
  - Category: Color-coded badges with direct editing
  - Sub-Category: Hierarchical organization
  - Tags: Vibrant colored chips (max 3 visible + counter)
  - Description: Truncated with ellipsis
  - Company: Auto-extracted from URLs
  - Date Added: Formatted timestamps
  - Actions: Edit/Delete controls

### 3. Smart Search & Filtering
- **Dual Search Modes**:
  - Knowledge Base Search: Standard text filtering
  - Semantic Search: AI-powered similarity matching
- **Filter Options**:
  - Category-based filtering
  - Tag-based filtering
  - Date range filtering
  - Favorites/Rating filtering

### 4. Knowledge Web Visualization
- **Interactive Graph**: Force-directed network showing item relationships
- **Connection Types**:
  - Semantic Similarity: AI-determined content relationships
  - Category Groupings: Items in same categories
  - Tag Connections: Shared tag relationships
- **Visual Features**:
  - Node sizing based on connection count
  - Category-specific coloring
  - Interactive zoom and pan
  - Click to focus on specific items

### 5. YouTube Video Integration
- **Video Processing**: Automatic transcript extraction and summarization
- **Content Analysis**: AI-generated summaries and keyword extraction
- **Seamless Integration**: YouTube videos become knowledge items

## User Interface Design

### Sidebar Navigation
- **Logo**: New TagTeam overlapping tags in gradient colors
- **Navigation Items**:
  - Knowledge Base (main grid view)
  - YouTube Summarizer (specialized video processing)
  - Knowledge Web (relationship visualization)
- **Category Browser**: Nested categories with item counts

### Main Content Area
- **Header**: Search controls with type selector (Knowledge Base vs Semantic)
- **Stats Display**: Total items count (simplified from previous Active/Pending breakdown)
- **Action Bar**: Add new items, filter controls, view toggles
- **Data Grid**: Professional AG Grid with custom TagTeam theming

### Visual Design System
- **Colors**:
  - Primary: Indigo (#6366F1) and Purple (#8B5CF6)
  - Secondary: Teal (#06B6D4) and Cyan (#0891B2)
  - Success: Green (#10B981)
  - Warning: Amber (#F59E0B)
  - Error: Red (#EF4444)
- **Spacing**: 8px base unit with Tailwind spacing scale
- **Typography**: Open Sans with 14px base, proper font weights
- **Shadows**: Subtle elevation with multiple shadow layers
- **Borders**: Rounded corners (8px default) with subtle border colors

## API Endpoints

### Knowledge Items
```typescript
GET    /api/knowledge-items          // Fetch all items
POST   /api/knowledge-items          // Create new item
GET    /api/knowledge-items/:id      // Get specific item
PUT    /api/knowledge-items/:id      // Update item
DELETE /api/knowledge-items/:id      // Delete item
GET    /api/knowledge-items/stats    // Get usage statistics
```

### Categories & Search
```typescript
GET    /api/categories               // Get all categories with counts
POST   /api/search                   // Semantic search endpoint
GET    /api/knowledge-web            // Generate relationship graph
```

### YouTube Integration
```typescript
POST   /api/youtube/process          // Process YouTube URLs
GET    /api/youtube/videos           // Fetch processed videos
```

## Real-time Features

### WebSocket Integration
- **Connection**: Automatic WebSocket connection on page load
- **Events**:
  - Item processing updates
  - New item notifications
  - Status changes
  - Real-time grid updates

### Background Processing
- **Async Content Processing**: Non-blocking AI analysis
- **Progress Indicators**: Real-time status updates
- **Error Handling**: Graceful degradation with retry logic

## AI Integration Details

### OpenAI GPT-4o Usage
- **Content Analysis**: Intelligent metadata extraction
- **Summarization**: Concise content summaries
- **Categorization**: Automatic category assignment
- **Tag Generation**: Relevant keyword extraction
- **Company Detection**: URL-based company identification

### Vector Search (ChromaDB)
- **Embeddings**: OpenAI text-embedding-ada-002
- **Similarity Threshold**: 0.3 for semantic connections
- **Storage**: In-memory for development, persistent for production
- **Search Functionality**: Cosine similarity matching

## Development Workflow

### Project Structure
```
├── client/src/
│   ├── components/          # Reusable UI components
│   ├── pages/              # Route-based page components
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Utility functions
│   └── assets/             # Static assets (logo, images)
├── server/
│   ├── services/           # Business logic services
│   ├── routes.ts           # API route definitions
│   ├── storage.ts          # Database abstraction
│   └── index.ts            # Server entry point
├── shared/
│   └── schema.ts           # Shared TypeScript types
└── attached_assets/        # User-uploaded files
```

### Key Commands
```bash
npm run dev                 # Start development server
npm run db:push            # Push schema changes to database
npm run build              # Build for production
```

## Current Implementation Status

### ✅ Completed Features
- Professional AG Grid with custom theming
- 5-star rating system
- AI-powered content analysis
- Real-time WebSocket updates
- YouTube video processing
- Knowledge web visualization
- Semantic search capabilities
- Responsive design
- Open Sans typography
- New TagTeam logo integration

### 🚧 Recent Improvements
- Standardized row heights (50px) for clean data table appearance
- Removed text wrapping for consistent formatting
- Simplified stats display (total items only)
- Removed semantic search from sidebar navigation
- Enhanced typography with Open Sans font

### 📋 Technical Notes for AI Collaboration
- Uses TypeScript throughout for type safety
- Drizzle ORM for database operations
- TanStack Query for efficient server state management
- Custom AG Grid theming with TagTeam brand colors
- WebSocket integration for real-time updates
- OpenAI API integration for content analysis
- ChromaDB for vector similarity search
- Express.js with proper error handling
- Responsive design with Tailwind CSS

This documentation provides a complete overview of the TagTeam Knowledge Hub's architecture, features, and implementation details for seamless collaboration with other AI systems.