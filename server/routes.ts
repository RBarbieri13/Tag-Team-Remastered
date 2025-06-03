import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { semanticSearch, initializeVectorDatabase, getVectorDatabaseStatus } from "./services/vectorService";
import { processYouTubeVideo, processBatchYouTubeVideos } from "./services/youtubeService";
import { generateKnowledgeWebData, getFocusedKnowledgeWeb } from "./services/knowledgeWebService";
import { addKnowledgeItemRequestSchema, searchKnowledgeRequestSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize vector database
  await initializeVectorDatabase();
  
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

  // Get knowledge item by ID
  app.get("/api/knowledge-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Handle stats endpoint specifically
      if (req.params.id === "stats") {
        const stats = await getKnowledgeItemStats();
        return res.json(stats);
      }
      
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }
      
      res.json(item);
    } catch (error) {
      console.error("Error fetching knowledge item:", error);
      res.status(500).json({ error: "Failed to fetch knowledge item" });
    }
  });

  // Add new knowledge item
  app.post("/api/knowledge-items", async (req, res) => {
    try {
      const validatedData = addKnowledgeItemRequestSchema.parse(req.body);
      
      const knowledgeItem = await processKnowledgeItem(validatedData.url, {
        name: validatedData.name,
        category: validatedData.category,
        subCategory: validatedData.subCategory,
        description: validatedData.description,
        company: validatedData.company,
        tags: validatedData.tags,
      });

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "knowledge-item-added",
        data: knowledgeItem
      });

      res.status(201).json(knowledgeItem);
    } catch (error) {
      console.error("Error adding knowledge item:", error);
      res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Update knowledge item
  app.patch("/api/knowledge-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const updatedItem = await storage.updateKnowledgeItem(id, updates);
      
      if (!updatedItem) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "knowledge-item-updated",
        data: updatedItem
      });

      res.json(updatedItem);
    } catch (error) {
      console.error("Error updating knowledge item:", error);
      res.status(500).json({ error: "Failed to update knowledge item" });
    }
  });

  // Delete knowledge item
  app.delete("/api/knowledge-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteKnowledgeItem(id);
      
      if (!success) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "knowledge-item-deleted",
        data: { id }
      });

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting knowledge item:", error);
      res.status(500).json({ error: "Failed to delete knowledge item" });
    }
  });

  // Bulk operations
  app.post("/api/knowledge-items/bulk-delete", async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "Invalid or empty ids array" });
      }

      const results = await Promise.allSettled(
        ids.map(id => storage.deleteKnowledgeItem(parseInt(id)))
      );

      const successful = results.filter(result => result.status === 'fulfilled' && result.value).length;
      const failed = results.length - successful;

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "knowledge-items-bulk-deleted",
        data: { ids: ids.filter((_, index) => results[index].status === 'fulfilled'), successful, failed }
      });

      res.json({ successful, failed, total: ids.length });
    } catch (error) {
      console.error("Error bulk deleting knowledge items:", error);
      res.status(500).json({ error: "Failed to bulk delete knowledge items" });
    }
  });

  app.post("/api/knowledge-items/bulk-update", async (req, res) => {
    try {
      const { ids, updates } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "Invalid or empty ids array" });
      }

      const results = await Promise.allSettled(
        ids.map(id => storage.updateKnowledgeItem(parseInt(id), updates))
      );

      const successful = results.filter(result => result.status === 'fulfilled' && result.value).length;
      const failed = results.length - successful;
      const updatedItems = results
        .filter(result => result.status === 'fulfilled' && result.value)
        .map(result => (result as PromiseFulfilledResult<any>).value);

      // Broadcast to WebSocket clients
      broadcastToClients({
        type: "knowledge-items-bulk-updated",
        data: { items: updatedItems, successful, failed }
      });

      res.json({ successful, failed, total: ids.length, items: updatedItems });
    } catch (error) {
      console.error("Error bulk updating knowledge items:", error);
      res.status(500).json({ error: "Failed to bulk update knowledge items" });
    }
  });

  // Search knowledge items
  app.post("/api/knowledge-items/search", async (req, res) => {
    try {
      const validatedData = searchKnowledgeRequestSchema.parse(req.body);
      const results = await searchKnowledgeItems(validatedData.query);
      res.json(results);
    } catch (error) {
      console.error("Error searching knowledge items:", error);
      res.status(500).json({ error: "Failed to search knowledge items" });
    }
  });

  // Semantic search knowledge items
  app.post("/api/knowledge-items/semantic-search", async (req, res) => {
    try {
      const { query, limit = 10 } = req.body;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required and must be a string" });
      }

      const results = await semanticSearch(query, limit);
      res.json(results);
    } catch (error) {
      console.error("Error performing semantic search:", error);
      res.status(500).json({ error: "Failed to perform semantic search" });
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

  // AI Categorization endpoints
  app.post("/api/knowledge-items/categorize-unsorted", async (req, res) => {
    try {
      const { batchCategorizeUnsortedItems } = await import("./services/aiCategorizationService");
      const result = await batchCategorizeUnsortedItems();
      res.json(result);
    } catch (error) {
      console.error("Error categorizing unsorted items:", error);
      res.status(500).json({ error: "Failed to categorize items" });
    }
  });

  app.post("/api/knowledge-items/:id/generate-tags", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      const { generateSmartTags } = await import("./services/mlRecommendationEngine");
      const tagSuggestions = await generateSmartTags(item);
      
      if (tagSuggestions.length > 0) {
        const tags = tagSuggestions.map(suggestion => suggestion.tag);
        const updatedItem = await storage.updateKnowledgeItem(id, { tags });
        
        // Broadcast to WebSocket clients
        broadcastToClients({
          type: "knowledge-item-updated",
          data: updatedItem
        });

        res.json({ tags: tagSuggestions, updated: updatedItem });
      } else {
        res.json({ tags: [], updated: null });
      }
    } catch (error) {
      console.error("Error generating tags:", error);
      res.status(500).json({ error: "Failed to generate tags" });
    }
  });

  // ML-powered recommendation endpoints
  app.get("/api/knowledge-items/:id/recommendations", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const limit = parseInt(req.query.limit as string) || 5;
      
      const item = await storage.getKnowledgeItem(id);
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      const { generateContentRecommendations } = await import("./services/mlRecommendationEngine");
      const recommendations = await generateContentRecommendations(item, limit);
      
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  app.get("/api/recommendations/personalized", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      
      const { getPersonalizedRecommendations } = await import("./services/mlRecommendationEngine");
      const recommendations = await getPersonalizedRecommendations(limit);
      
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating personalized recommendations:", error);
      res.status(500).json({ error: "Failed to generate personalized recommendations" });
    }
  });

  // Semantic search endpoint
  app.post("/api/knowledge-items/semantic-search", async (req, res) => {
    try {
      const { query, limit = 10 } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required and must be a string" });
      }

      const searchResults = await semanticSearch(query, limit);
      
      // Get full knowledge items for the search results
      const items = [];
      for (const result of searchResults) {
        const item = await storage.getKnowledgeItem(result.id);
        if (item) {
          items.push({
            ...item,
            similarityScore: result.score
          });
        }
      }

      res.json(items);
    } catch (error) {
      console.error("Error in semantic search:", error);
      res.status(500).json({ error: "Failed to perform semantic search" });
    }
  });

  // Migrate old categories to granular system
  app.post('/api/knowledge-items/migrate-categories', async (req, res) => {
    try {
      const items = await storage.getAllKnowledgeItems();
      let processed = 0;
      let updated = 0;

      const { categorizeItem } = await import('./services/categoryMappingService');

      for (const item of items) {
        if (item.category === 'AI Tools' || !item.category || item.category === 'Miscellaneous & Uncategorized') {
          processed++;
          
          // Use the enhanced categorization system
          const newCategory = categorizeItem(item);
          
          // Extract tags from category
          const tags: string[] = [];
          const url = item.url.toLowerCase();
          const name = (item.name || '').toLowerCase();
          
          if (url.includes('github.com')) tags.push('github', 'code');
          if (url.includes('youtube.com')) tags.push('video', 'tutorial');
          if (newCategory.category.includes('AI')) tags.push('ai', 'artificial intelligence');
          if (newCategory.category.includes('Code')) tags.push('programming', 'development');
          
          const existingTags = item.tags || [];
          const allTags = existingTags.concat(tags);
          const uniqueTags = allTags.filter((tag, index) => allTags.indexOf(tag) === index);
          
          await storage.updateKnowledgeItem(item.id, {
            category: newCategory.category,
            subCategory: newCategory.subCategory,
            tags: uniqueTags.slice(0, 5)
          });
          updated++;
          
          // Add delay to avoid overwhelming the system
          if (processed % 10 === 0) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }
      }
      
      res.json({ processed, updated });
    } catch (error: any) {
      console.error('Error in category migration:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vector database status endpoint
  app.get("/api/vector-status", async (req, res) => {
    try {
      const status = await getVectorDatabaseStatus();
      res.json(status);
    } catch (error) {
      console.error("Error getting vector status:", error);
      res.status(500).json({ error: "Failed to get vector database status" });
    }
  });

  // YouTube Summarizer API Routes
  
  // Process single YouTube video
  app.post("/api/youtube/process", async (req, res) => {
    try {
      const { url } = req.body;
      
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: "YouTube URL is required" });
      }

      const item = await processYouTubeVideo(url);
      
      // Broadcast update to connected clients
      broadcastToClients({
        type: 'youtube_processing_started',
        data: item
      });

      res.status(201).json(item);
    } catch (error) {
      console.error("Error processing YouTube video:", error);
      res.status(500).json({ error: "Failed to process YouTube video" });
    }
  });

  // Process multiple YouTube videos
  app.post("/api/youtube/batch", async (req, res) => {
    try {
      const { urls } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "Array of YouTube URLs is required" });
      }

      if (urls.length > 10) {
        return res.status(400).json({ error: "Maximum 10 URLs allowed per batch" });
      }

      const items = await processBatchYouTubeVideos(urls);
      
      // Broadcast batch processing started
      broadcastToClients({
        type: 'youtube_batch_started',
        data: { count: items.length, items }
      });

      res.status(201).json(items);
    } catch (error) {
      console.error("Error processing YouTube batch:", error);
      res.status(500).json({ error: "Failed to process YouTube videos" });
    }
  });

  // Knowledge Web API Routes
  
  // Get complete knowledge web data
  app.get("/api/knowledge-web/data", async (req, res) => {
    try {
      const webData = await generateKnowledgeWebData();
      res.json(webData);
    } catch (error) {
      console.error("Error generating knowledge web:", error);
      res.status(500).json({ error: "Failed to generate knowledge web data" });
    }
  });

  // Get focused knowledge web around specific node
  app.get("/api/knowledge-web/focus/:nodeId", async (req, res) => {
    try {
      const { nodeId } = req.params;
      const depth = parseInt(req.query.depth as string) || 2;
      
      const focusedData = await getFocusedKnowledgeWeb(nodeId, depth);
      res.json(focusedData);
    } catch (error) {
      console.error("Error generating focused knowledge web:", error);
      res.status(500).json({ error: "Failed to generate focused knowledge web" });
    }
  });

  // Bookmark Import API
  app.post("/api/import/bookmarks", async (req, res) => {
    try {
      const { htmlContent } = req.body;
      
      if (!htmlContent || typeof htmlContent !== 'string') {
        return res.status(400).json({ error: "HTML content is required" });
      }

      const { importBookmarks } = await import("./services/bookmarkImportService");
      const stats = await importBookmarks(htmlContent);
      
      // Broadcast import completion to connected clients
      broadcastToClients({
        type: 'bookmarks_imported',
        data: stats
      });
      
      res.json({ 
        success: true, 
        stats
      });
    } catch (error) {
      console.error("Bookmark import error:", error);
      res.status(500).json({ 
        error: "Failed to import bookmarks",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // ML-Powered Recommendations API Routes
  
  // Get personalized content recommendations
  app.get("/api/recommendations", async (req, res) => {
    try {
      const { generateContentRecommendations } = await import("./services/mlRecommendationService");
      const limit = parseInt(req.query.limit as string) || 5;
      const recommendations = await generateContentRecommendations(undefined, limit);
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating recommendations:", error);
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  // Get category-specific recommendations
  app.get("/api/recommendations/category/:category", async (req, res) => {
    try {
      const { getCategoryRecommendations } = await import("./services/mlRecommendationService");
      const category = req.params.category;
      const limit = parseInt(req.query.limit as string) || 5;
      const recommendations = await getCategoryRecommendations(category, limit);
      res.json(recommendations);
    } catch (error) {
      console.error("Error generating category recommendations:", error);
      res.status(500).json({ error: "Failed to generate category recommendations" });
    }
  });

  // Generate auto-tags for content
  app.post("/api/auto-tags", async (req, res) => {
    try {
      const { generateAutoTags } = await import("./services/mlRecommendationService");
      const { content, url, existingTags } = req.body;
      const suggestions = await generateAutoTags(content, url, existingTags);
      res.json(suggestions);
    } catch (error) {
      console.error("Error generating auto tags:", error);
      res.status(500).json({ error: "Failed to generate auto tags" });
    }
  });

  // Get trending tags
  app.get("/api/trending-tags", async (req, res) => {
    try {
      const { getTrendingTags } = await import("./services/mlRecommendationService");
      const limit = parseInt(req.query.limit as string) || 10;
      const trendingTags = await getTrendingTags(limit);
      res.json(trendingTags);
    } catch (error) {
      console.error("Error getting trending tags:", error);
      res.status(500).json({ error: "Failed to get trending tags" });
    }
  });

  // Filter by category
  app.get("/api/knowledge-items/category/:category", async (req, res) => {
    try {
      const category = req.params.category;
      const items = await storage.getKnowledgeItemsByCategory(category);
      res.json(items);
    } catch (error) {
      console.error("Error fetching items by category:", error);
      res.status(500).json({ error: "Failed to fetch items by category" });
    }
  });

  // Filter by status
  app.get("/api/knowledge-items/status/:status", async (req, res) => {
    try {
      const status = req.params.status;
      const items = await storage.getKnowledgeItemsByStatus(status);
      res.json(items);
    } catch (error) {
      console.error("Error fetching items by status:", error);
      res.status(500).json({ error: "Failed to fetch items by status" });
    }
  });

  // Get favorites
  app.get("/api/knowledge-items/favorites", async (req, res) => {
    try {
      const items = await storage.getFavoriteKnowledgeItems();
      res.json(items);
    } catch (error) {
      console.error("Error fetching favorite items:", error);
      res.status(500).json({ error: "Failed to fetch favorite items" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);
    console.log('WebSocket client connected');

    ws.on('close', () => {
      clients.delete(ws);
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });

  function broadcastToClients(message: any) {
    const messageStr = JSON.stringify(message);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  return httpServer;
}
