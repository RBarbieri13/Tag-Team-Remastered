import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { addKnowledgeItemRequestSchema, searchKnowledgeRequestSchema } from "@shared/schema";
import { contentParsingService } from "./services/contentParsingService";
import { generateSmartTags } from "./services/aiTagGenerationService";
import { enhancedContentProcessor } from "./services/enhancedContentProcessor";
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

  // Generate AI summary for knowledge item
  app.post("/api/knowledge-items/:id/generate-summary", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ message: "Knowledge item not found" });
      }

      // Use AI categorization service to generate summary
      const { categorizeKnowledgeItem } = await import('./services/aiCategorizationService');
      const result = await categorizeKnowledgeItem(item);
      
      // Update item with new summary
      const updatedItem = await storage.updateKnowledgeItem(id, {
        summary: result.description || result.reasoning,
        description: result.description
      });
      
      res.json({ success: true, summary: result.description || result.reasoning, item: updatedItem });
    } catch (error) {
      console.error('Error generating summary:', error);
      res.status(500).json({ message: "Failed to generate summary" });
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

  // AI Tag Generation endpoint
  app.post('/api/ai/generate-tags', async (req, res) => {
    try {
      const { content, existingTags = [], maxSuggestions = 15 } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: 'Content is required for tag generation' });
      }

      const suggestions = await generateSmartTags(content, existingTags, maxSuggestions);
      
      res.json({
        success: true,
        suggestions
      });
    } catch (error) {
      console.error('Error generating AI tags:', error);
      res.status(500).json({ 
        error: 'Failed to generate AI tags',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Enhanced Content Processing endpoint
  app.post('/api/content/process-enhanced', async (req, res) => {
    try {
      const { source, contentType, saveToDatabase = false, itemId } = req.body;
      
      if (!source) {
        return res.status(400).json({ error: 'Content source is required' });
      }

      const result = await enhancedContentProcessor.processContent(source, contentType);
      
      // Optionally save to database if itemId provided
      if (saveToDatabase && itemId) {
        const success = await storage.markItemAsProcessed(
          itemId,
          result.outline,
          result.summary,
          result.parsedContent.text
        );
        
        if (!success) {
          console.warn('Failed to save processing results to database');
        }
      }
      
      res.json({
        success: true,
        parsedContent: result.parsedContent,
        outline: result.outline,
        summary: result.summary,
        metadata: {
          wordCount: result.parsedContent.metadata.wordCount,
          processingTime: result.outline.metadata.processingTime,
          sourceType: result.parsedContent.metadata.contentType
        }
      });
    } catch (error) {
      console.error('Error in enhanced content processing:', error);
      res.status(500).json({ 
        error: 'Failed to process content',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Batch process unprocessed items
  app.post('/api/content/batch-process', async (req, res) => {
    try {
      const { limit = 10 } = req.body;
      const unprocessedItems = await storage.getUnprocessedItems();
      const itemsToProcess = unprocessedItems.slice(0, limit);
      
      const results = [];
      let processed = 0;
      let failed = 0;

      for (const item of itemsToProcess) {
        try {
          const result = await enhancedContentProcessor.processContent(item.url, 'url');
          
          const success = await storage.markItemAsProcessed(
            item.id,
            result.outline,
            result.summary,
            result.parsedContent.text
          );
          
          if (success) {
            processed++;
            results.push({
              id: item.id,
              status: 'success',
              outline: result.outline,
              summary: result.summary
            });
          } else {
            failed++;
            results.push({
              id: item.id,
              status: 'database_error'
            });
          }
        } catch (error) {
          failed++;
          results.push({
            id: item.id,
            status: 'processing_error',
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      res.json({
        success: true,
        summary: {
          total: itemsToProcess.length,
          processed,
          failed
        },
        results
      });
    } catch (error) {
      console.error('Error in batch processing:', error);
      res.status(500).json({ 
        error: 'Failed to batch process items',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get unprocessed items
  app.get('/api/content/unprocessed', async (req, res) => {
    try {
      const items = await storage.getUnprocessedItems();
      res.json({
        success: true,
        items,
        count: items.length
      });
    } catch (error) {
      console.error('Error fetching unprocessed items:', error);
      res.status(500).json({ 
        error: 'Failed to fetch unprocessed items',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Industry-specific hierarchical reorganization
  app.post("/api/knowledge-items/reorganize-hierarchy", async (req, res) => {
    try {
      const items = await storage.getAllKnowledgeItems();
      const { batchCategorizeItems } = await import('./services/industryCategorizationService');
      
      const categorizations = await batchCategorizeItems(items);
      let updatedCount = 0;
      
      const categorizationArray = Array.from(categorizations.entries());
      for (const [itemId, categorization] of categorizationArray) {
        await storage.updateKnowledgeItem(itemId, {
          category: categorization.categoryName,
          tags: categorization.suggestedTags
        });
        updatedCount++;
      }
      
      res.json({ 
        processed: items.length, 
        updated: updatedCount,
        message: `Successfully reorganized ${updatedCount} items using industry hierarchy`
      });
    } catch (error: any) {
      console.error("Failed to reorganize hierarchy:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Create HTTP server without WebSocket for now to avoid connection issues
  const server = createServer(app);
  return server;
}