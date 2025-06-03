# TagTeam Knowledge Hub

An intelligent, interconnected knowledge base platform that transforms content discovery through advanced AI-driven analysis and personalized learning experiences.

## Features

### 🧠 AI-Powered Intelligence
- **Smart Categorization**: Automatic content analysis with 30+ granular categories
- **Content Recommendations**: ML-powered suggestions based on user behavior
- **Smart Tagging**: AI-generated tags for enhanced discoverability
- **Semantic Search**: Vector-based content similarity matching

### 📊 Advanced Data Management
- **Professional Data Grid**: AG Grid integration with hover actions and kebab menus
- **Visual Hierarchy**: Enhanced readability with zebra striping and typography
- **Bulk Operations**: Multi-select with contextual batch actions
- **Real-time Updates**: WebSocket integration for live data synchronization

### 🎨 Modern UI/UX
- **Two-Level Navigation**: Elegant blue-tinted sidebar with responsive design
- **Granular Categories**: 30 specialized categories instead of broad groupings
- **Hover-to-Show Actions**: Reduced visual clutter with progressive disclosure
- **Reset Filters**: One-click return to original view

### 🔧 Technical Architecture
- **Frontend**: React + TypeScript with Vite
- **Backend**: Express.js with PostgreSQL
- **AI Integration**: OpenAI GPT-4o for content analysis
- **Real-time**: WebSocket communication
- **Styling**: Tailwind CSS with shadcn/ui components

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tagteam-knowledge-hub.git
   cd tagteam-knowledge-hub
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file with:
   ```
   DATABASE_URL=postgresql://username:password@host:port/database
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Database Setup**
   ```bash
   npm run db:push
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

Visit `http://localhost:5000` to access the application.

## Key Components

### Data Grid Enhancements
- **Hover Actions**: Actions only appear on row hover to reduce visual clutter
- **Kebab Menu**: Three-dot menu with favorite, edit, and delete options
- **Visual Hierarchy**: NAME field emphasized as primary identifier
- **Zebra Striping**: Alternating row colors for better scannability

### Category System
- **Granular Structure**: 30 specific categories replacing broad groupings
- **AI Classification**: Automatic categorization using pattern matching and AI
- **Migration Tools**: One-click migration from legacy broad categories

### Smart Features
- **Auto-Import**: Bookmark HTML file parsing and import
- **Content Analysis**: AI-powered description and tag generation
- **Recommendations**: ML-based content discovery
- **Vector Search**: Semantic similarity matching

## API Endpoints

### Knowledge Items
- `GET /api/knowledge-items` - List all items
- `POST /api/knowledge-items` - Create new item
- `PUT /api/knowledge-items/:id` - Update item
- `DELETE /api/knowledge-items/:id` - Delete item

### AI Features
- `POST /api/knowledge-items/migrate-categories` - Migrate to granular categories
- `POST /api/knowledge-items/categorize-unsorted` - AI batch categorization
- `GET /api/knowledge-items/:id/recommendations` - Get recommendations

### Analytics
- `GET /api/knowledge-items/stats` - Usage statistics
- `GET /api/categories` - Category distribution
- `POST /api/knowledge-items/semantic-search` - Vector search

## Development

### Project Structure
```
├── client/             # React frontend
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Application pages
│   │   └── lib/        # Utilities and helpers
├── server/             # Express backend
│   ├── services/       # Business logic
│   ├── routes.ts       # API endpoints
│   └── storage.ts      # Database operations
├── shared/             # Shared types and schemas
└── docs/               # Documentation
```

### Key Technologies
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Express.js, Drizzle ORM, PostgreSQL
- **UI Components**: shadcn/ui, AG Grid, Radix UI
- **AI/ML**: OpenAI GPT-4o, Vector embeddings
- **Real-time**: WebSocket (ws library)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Built with modern web technologies and AI integration
- Inspired by knowledge management best practices
- Designed for scalability and user experience