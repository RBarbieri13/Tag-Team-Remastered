import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { addKnowledgeItemRequestSchema, searchKnowledgeRequestSchema } from "@shared/schema";
import { contentParsingService } from "./services/contentParsingService";
import multer from 'multer';

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure multer for file uploads
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
  });

  // Knowledge Base API Routes
  
  // Get all knowledge items
  app.get("/api/knowledge-items", async (req, res) => {
    try {
      const items = await storage.getAllKnowledgeItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching knowledge items:", error);
      res.status(500).json({ error: "Failed to fetch knowledge items" });
    }
  });

  // Generate knowledge map for a specific item
  app.post("/api/knowledge-items/:id/generate-map", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      // Generate knowledge map based on the actual item data
      const itemName = item.name || 'Knowledge Item';
      const itemCategory = item.category || 'General';
      const itemTags = item.tags || [];
      const itemDescription = item.description || `Analysis of ${item.url}`;
      
      // Create nodes from actual item data
      const categoryNode = itemCategory ? `category-${itemCategory.toLowerCase().replace(/\s+/g, '-')}` : 'category-general';
      const tagNodes = itemTags.slice(0, 4).map((tag, i) => `tag-${i}`);
      
      const nodes = [
        {
          id: 'root',
          label: itemName,
          description: itemDescription,
          level: 0,
          children: [categoryNode, 'overview', 'details'],
          position: { x: 250, y: 50 }
        },
        {
          id: categoryNode,
          label: `Category: ${itemCategory}`,
          description: `This item belongs to the ${itemCategory} category`,
          level: 1,
          parentId: 'root',
          children: tagNodes,
          position: { x: 100, y: 200 }
        },
        {
          id: 'overview',
          label: 'Overview',
          description: 'High-level summary and purpose',
          level: 1,
          parentId: 'root',
          children: ['purpose', 'scope'],
          position: { x: 250, y: 200 }
        },
        {
          id: 'details',
          label: 'Technical Details',
          description: 'Specific features and implementation',
          level: 1,
          parentId: 'root',
          children: ['features', 'technology'],
          position: { x: 400, y: 200 }
        }
      ];

      // Add tag nodes based on actual tags
      itemTags.slice(0, 4).forEach((tag, i) => {
        nodes.push({
          id: `tag-${i}`,
          label: tag,
          description: `Related to: ${tag}`,
          level: 2,
          parentId: categoryNode,
          children: [],
          position: { x: 50 + (i * 50), y: 350 }
        });
      });

      // Add additional detail nodes
      nodes.push(
        {
          id: 'purpose',
          label: 'Purpose',
          description: 'Primary function and objectives',
          level: 2,
          parentId: 'overview',
          children: [],
          position: { x: 200, y: 350 }
        },
        {
          id: 'scope',
          label: 'Scope',
          description: 'Application domain and use cases',
          level: 2,
          parentId: 'overview',
          children: [],
          position: { x: 300, y: 350 }
        },
        {
          id: 'features',
          label: 'Key Features',
          description: 'Main capabilities and functionality',
          level: 2,
          parentId: 'details',
          children: [],
          position: { x: 350, y: 350 }
        },
        {
          id: 'technology',
          label: 'Technology Stack',
          description: 'Technical architecture and tools',
          level: 2,
          parentId: 'details',
          children: [],
          position: { x: 450, y: 350 }
        }
      );

      // Generate edges based on the node relationships
      const edges = [
        { id: 'root-category', source: 'root', target: categoryNode, type: 'hierarchy' },
        { id: 'root-overview', source: 'root', target: 'overview', type: 'hierarchy' },
        { id: 'root-details', source: 'root', target: 'details', type: 'hierarchy' },
        { id: 'overview-purpose', source: 'overview', target: 'purpose', type: 'hierarchy' },
        { id: 'overview-scope', source: 'overview', target: 'scope', type: 'hierarchy' },
        { id: 'details-features', source: 'details', target: 'features', type: 'hierarchy' },
        { id: 'details-technology', source: 'details', target: 'technology', type: 'hierarchy' }
      ];

      // Add edges for tag nodes
      itemTags.slice(0, 4).forEach((tag, i) => {
        edges.push({
          id: `category-tag-${i}`,
          source: categoryNode,
          target: `tag-${i}`,
          type: 'hierarchy'
        });
      });

      const knowledgeMap = {
        nodes,
        edges,
        metadata: {
          title: itemName,
          summary: `Knowledge map for ${itemName} - A ${itemCategory} resource with ${itemTags.length} related topics`,
          totalNodes: nodes.length,
          maxDepth: 2,
          contentType: 'knowledge-item',
          source: item.url
        }
      };

      res.json(knowledgeMap);
    } catch (error) {
      console.error("Error generating knowledge map:", error);
      res.status(500).json({ error: "Failed to generate knowledge map" });
    }
  });

  // Get knowledge base stats
  app.get("/api/knowledge-items/stats", async (req, res) => {
    try {
      const stats = await getKnowledgeItemStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Get categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Enhanced content processing endpoints
  app.post('/api/content/analyze', async (req, res) => {
    try {
      const { source, contentType } = req.body;
      
      if (!source) {
        return res.status(400).json({ error: 'Source is required' });
      }

      // Parse content using enhanced pipeline
      const parsedContent = await contentParsingService.parseContent(source, contentType);
      
      res.json({
        success: true,
        content: parsedContent
      });
    } catch (error) {
      console.error('Error analyzing content:', error);
      res.status(500).json({ 
        error: 'Failed to analyze content',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/content/outline', async (req, res) => {
    try {
      const { source, contentType } = req.body;
      
      if (!source) {
        return res.status(400).json({ error: 'Source is required' });
      }

      // Parse content and generate outline using GPT-4o
      const parsedContent = await contentParsingService.parseContent(source, contentType);
      const outlineTree = await contentParsingService.generateOutline(parsedContent);
      
      res.json({
        success: true,
        outline: outlineTree,
        metadata: {
          source,
          contentType: parsedContent.metadata.contentType,
          wordCount: parsedContent.metadata.wordCount,
          generatedAt: new Date()
        }
      });
    } catch (error) {
      console.error('Error generating outline:', error);
      res.status(500).json({ 
        error: 'Failed to generate outline',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post('/api/content/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { buffer, originalname, mimetype } = req.file;
      
      // Parse uploaded file content using enhanced pipeline
      const parsedContent = await contentParsingService.parseFromBuffer(
        buffer, 
        originalname, 
        mimetype
      );
      
      res.json({
        success: true,
        content: parsedContent,
        filename: originalname
      });
    } catch (error) {
      console.error('Error processing uploaded file:', error);
      res.status(500).json({ 
        error: 'Failed to process uploaded file',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // AI Tools Collection API routes
  app.get("/api/ai-tools", async (req, res) => {
    try {
      const { folder, search } = req.query;
      
      let tools;
      if (search && typeof search === 'string') {
        tools = await storage.searchAiTools(search);
      } else if (folder && typeof folder === 'string') {
        tools = await storage.getAiToolsByFolder(folder);
      } else {
        tools = await storage.getAllAiTools();
      }
      
      res.json(tools);
    } catch (error) {
      console.error("Error fetching AI tools:", error);
      res.status(500).json({ error: "Failed to fetch AI tools" });
    }
  });

  app.get("/api/ai-tools/stats", async (req, res) => {
    try {
      const stats = await storage.getAiToolsStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching AI tools stats:", error);
      res.status(500).json({ error: "Failed to fetch AI tools stats" });
    }
  });

  // Create HTTP server without WebSocket for now to avoid connection issues
  const server = createServer(app);
  return server;
}