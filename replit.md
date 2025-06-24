# TagTeam Knowledge Hub - Digital Atelier

## Overview
A sophisticated AI-powered knowledge management application featuring the "Digital Atelier" design philosophy - a high-end creative suite aesthetic with clean typography, sophisticated color palette, and minimalist gallery-like interface.

## Recent Changes
✓ **2024-12-24**: Implemented Digital Atelier design philosophy
- Replaced redundant left menu with AI-powered Hub Command Bar
- Created Smart Table with expandable inline detail views  
- Applied sophisticated color palette (Deep Plum #585076, Gallery Wall #F7F7F5)
- Added slash commands for quick actions (/find, /create, /goto)
- Implemented muted tag palette (Terracotta, Sage Green, Dusty Blue, Ochre)
- Built expandable rows with AI summaries and collaborative comments
- Enhanced information density with compact 48px row height

## Project Architecture

### Core Components
- **HubCommandBar**: Command-driven interface with natural language processing
- **DigitalAtelierSmartTable**: Expandable table with inline detail views
- **AI Services**: Categorization and summary generation using GPT-4o
- **Database**: PostgreSQL with 173 knowledge items across unified categories

### Design System
- **Primary Canvas**: Pure White (#FFFFFF) for data table
- **Frame Colors**: Warm Greige (#F7F7F5) for navigation and headers
- **Accent**: Deep Plum (#585076) for primary actions
- **Typography**: Dark Charcoal (#1A1A1A) with medium gray (#888888) for secondary text
- **Borders**: Subtle (#EAEAEA) with no vertical borders in table

### Data Model
- Knowledge items with AI-generated categories and tags
- Expandable metadata including status, priority, platform, and use case
- Collaborative features with comments and activity tracking
- Real-time AI summary generation

## User Preferences
- Prefers sophisticated, minimalist design over busy interfaces
- Values high information density with clean visual hierarchy
- Appreciates command-driven workflows for efficiency
- Likes harmonious color palettes over rainbow tag systems

## Technical Decisions
- React with TypeScript for type safety
- TanStack Query for data management
- Tailwind CSS with custom Digital Atelier color variables
- Express.js backend with Drizzle ORM
- OpenAI integration for AI-powered features

## Deployment Status
Ready for production with all 173 knowledge items properly categorized and the enhanced UI/UX workflow implemented.