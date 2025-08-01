# TagTeam Knowledge Hub

## Overview
TagTeam Knowledge Hub is an AI-powered knowledge management platform designed for advanced content discovery through AI-driven analysis and personalized learning experiences. It functions as an intelligent, interconnected knowledge base offering automatic content categorization, semantic search, and professional data visualization. The platform aims to transform content discovery and enhance knowledge organization.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Core Architecture
- **Frontend**: React 18 with TypeScript, Vite, Wouter for routing, TanStack Query for server state, Tailwind CSS with custom design system, Radix UI and shadcn/ui components, AG Grid Community for data tables, and Heroicons/Lucide React for icons.
- **Backend**: Node.js with Express.js and TypeScript.
- **Database**: PostgreSQL with Drizzle ORM.
- **AI Integration**: OpenAI GPT-4o for content analysis and categorization.
- **Vector Search**: ChromaDB (planned) for semantic similarity.
- **Real-time**: WebSocket connections for live updates.
- **Content Processing**: Cheerio for web scraping and HTML parsing.

### Database Design
The application utilizes a PostgreSQL database with a rich, multi-dimensional schema:
- `knowledge_items_v2`: Stores knowledge items with 41 rich metadata fields including identity, classification (topic_category, parent_nodes, tags), attribution, functional aspects, user interaction, and AI metadata with confidence scores. Supports multi-dimensional hierarchy coordinates (topic, organization, functional, temporal).
- `knowledge_attachments`: For associated attachments.
- `knowledge_item_relationships_v2`: Tracks advanced relationships with strength, confidence, and context fields.

### Key Features
- **AI-Powered Content Analysis**: Automatic categorization and metadata generation using OpenAI GPT-4o, with over 30 granular categories and 10 content types.
- **Professional Data Grid**: AG Grid integration supporting hover actions, sorting, filtering, and bulk operations.
- **Knowledge Graph Visualization**: Interactive Cytoscape.js graph displaying relationships and supporting Neo4j integration for hybrid architecture with graceful fallback.
- **Hierarchical Knowledge System**: Tree-based knowledge organization with parent-child relationships and a granular rebalancing engine that ensures all leaf categories contain a maximum of 8 items through AI-powered splitting and semantic analysis.
- **Real-time Updates**: WebSocket integration for live data synchronization.
- **Multi-View Interface**: Includes Grid view, AI news, ML recommendations, and knowledge graph visualization.
- **Figma MCP Integration**: Seamless design-to-code workflow with automatic component sync, design token extraction, and React component generation from Figma designs.

### Data Flow
Content is ingested via user-submitted URLs. OpenAI GPT-4o processes the content, extracts metadata, and stores it in PostgreSQL. WebSockets then push real-time updates to connected clients, and data is displayed via AG Grid.

## External Dependencies

- **OpenAI API**: Used for content analysis and categorization (GPT-4o model).
- **PostgreSQL**: The primary database for persistent storage.
- **Drizzle ORM**: For type-safe database operations and migrations via Drizzle Kit.
- **Vite**: Frontend build tool.
- **Tailwind CSS**: Utility-first styling framework.