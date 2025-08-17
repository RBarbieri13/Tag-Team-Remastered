# TagTeam Knowledge Hub

## Overview

TagTeam Knowledge Hub is an AI-powered knowledge management platform designed to revolutionize content discovery through advanced AI analysis and personalized learning. It functions as an intelligent, interconnected knowledge base offering automatic content categorization, semantic search capabilities, professional data visualization, and a sophisticated multi-dimensional knowledge graph. The platform aims to transform how users interact with and manage information.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with Hot Module Replacement (HMR)
- **Routing**: Wouter
- **State Management**: TanStack Query (React Query v5)
- **Styling**: Tailwind CSS with custom design system, Radix UI primitives, shadcn/ui components
- **Data Grid**: AG Grid Community
- **Icons**: Heroicons and Lucide React

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Integration**: OpenAI GPT-4o for content analysis and categorization
- **Vector Search**: ChromaDB (planned)
- **Real-time**: WebSocket connections
- **Content Processing**: Cheerio for web scraping

### Database Design
The application primarily uses PostgreSQL with a comprehensive schema for `knowledge_items` and `hierarchical_relationships`. The `knowledge_items` table is designed to store rich metadata, supporting multi-dimensional hierarchy through JSONB-based coordinates for topic, organization, functional, and temporal dimensions. It includes fields for identity, classification, attribution, functionality, user interaction, and AI-generated metadata with confidence scores.

### Key Components
- **AI-Powered Content Analysis**: Automatic categorization and metadata generation using OpenAI GPT-4o with 30+ granular categories and 41 rich metadata fields.
- **Professional Data Grid**: AG Grid integration for advanced table functionality (hover actions, sorting, filtering, bulk operations).
- **Knowledge Graph Visualization**: Interactive Cytoscape.js graph for visualizing node relationships and a real-time hierarchical graph displaying rebalanced categories.
- **Hierarchical Knowledge System**: Tree-based knowledge organization with parent-child relationships, evolving into a rich multi-dimensional knowledge graph that allows items to exist in multiple hierarchy dimensions simultaneously.
- **Granular Rebalancing Engine**: An automated system utilizing AI to analyze and rebalance category distribution, enforcing rules (e.g., max 8 items per leaf node) by creating new subcategories and re-assigning items semantically.
- **Real-time Updates**: WebSocket integration for live data synchronization across the platform.

### Core Features
- **Multi-View Interface**: Grid view, AI news, ML recommendations, and knowledge graph visualization.
- **Knowledge Management**: CRUD operations with favorites, ratings, and status tracking.
- **Dynamic Content Ingestion**: Users submit URLs, which are then processed by AI for metadata extraction and storage.
- **Enhanced Search**: Multi-criteria search across all rich metadata fields, supported by AI-driven smart categorization.

## External Dependencies

### Required APIs
- **OpenAI API**: For content analysis, categorization, and metadata generation (GPT-4o model).
- **PostgreSQL**: Primary database for persistent storage.

### Optional Integrations (Planned)
- **News API**: For news aggregation features.
- **GitHub API**: For repository-related content.
- **YouTube API**: For video summarization.

### Development Dependencies
- **Vite**: Frontend build tool and development server.
- **Drizzle Kit**: Database migrations and schema management.
- **TypeScript**: Type safety across the application.
- **Tailwind CSS**: Utility-first styling framework.

## Documentation

### Technical Architecture Documentation
- **BACKEND_ARCHITECTURE_VISION.md**: Comprehensive technical document explaining the core vision, AI-native design philosophy, and intelligent systems that power the TagTeam Knowledge Hub. This document focuses on the mechanisms, multi-dimensional knowledge graph architecture, and the end goal of creating ambient intelligence for knowledge workers.

## Recent Changes (January 17, 2025)

### Backend Architecture Documentation Complete
- **Technical Vision Document**: Created comprehensive BACKEND_ARCHITECTURE_VISION.md explaining the AI-native design philosophy and intelligent systems
- **Multi-Dimensional Knowledge Graph**: Documented the 41-field metadata schema and hierarchy coordinates system  
- **Intelligent Systems Coverage**: Complete documentation of AI-powered content intelligence, granular rebalancing engine, vector-based semantic search, and real-time knowledge orchestration
- **Vision & Goals**: Clear articulation of the end goal to create ambient knowledge intelligence where discovery is effortless and organization is invisible