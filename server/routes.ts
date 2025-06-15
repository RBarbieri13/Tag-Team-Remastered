import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { processKnowledgeItem, searchKnowledgeItems, getKnowledgeItemStats, getCategories } from "./services/knowledgeService";
import { semanticSearch, initializeVectorDatabase, getVectorDatabaseStatus } from "./services/vectorService";
import { processYouTubeVideo, processBatchYouTubeVideos } from "./services/youtubeService";
import { generateKnowledgeWebData, getFocusedKnowledgeWeb } from "./services/knowledgeWebService";
import { knowledgeMappingService } from "./services/knowledgeMappingService";
import { contentParsingService } from "./services/contentParsingService";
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
      const categoryNode = itemCategory ? `category-${itemCategory.toLowerCase()}` : 'category-general';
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
              level: 1,
              parentId: 'root',  
              children: ['app1', 'app2'],
              position: { x: 400, y: 200 }
            },
            {
              id: 'concept1',
              label: 'Core Functionality',
              description: 'Primary purpose and operation',
              level: 2,
              parentId: 'concepts',
              children: [],
              position: { x: 50, y: 350 }
            },
            {
              id: 'concept2',
              label: 'Technical Architecture',
              description: 'System design and structure',
              level: 2,
              parentId: 'concepts',
              children: [],
              position: { x: 150, y: 350 }
            },
            {
              id: 'feature1',
              label: 'User Interface',
              description: 'Interface design and interaction',
              level: 2,
              parentId: 'features',
              children: [],
              position: { x: 200, y: 350 }
            },
            {
              id: 'feature2',
              label: 'Performance Metrics',
              description: 'Speed, accuracy, and efficiency',
              level: 2,
              parentId: 'features',
              children: [],
              position: { x: 300, y: 350 }
            },
            {
              id: 'app1',
              label: 'Business Applications',
              description: 'Enterprise and commercial use',
              level: 2,
              parentId: 'applications',
              children: [],
              position: { x: 350, y: 350 }
            },
            {
              id: 'app2',
              label: 'Personal Use Cases',
              description: 'Individual and personal applications',
              level: 2,
              parentId: 'applications',
              children: [],
              position: { x: 450, y: 350 }
            }
          ],
          edges: [
            { id: 'root-concepts', source: 'root', target: 'concepts', type: 'hierarchy' },
            { id: 'root-features', source: 'root', target: 'features', type: 'hierarchy' },
            { id: 'root-applications', source: 'root', target: 'applications', type: 'hierarchy' },
            { id: 'concepts-concept1', source: 'concepts', target: 'concept1', type: 'hierarchy' },
            { id: 'concepts-concept2', source: 'concepts', target: 'concept2', type: 'hierarchy' },
            { id: 'features-feature1', source: 'features', target: 'feature1', type: 'hierarchy' },
            { id: 'features-feature2', source: 'features', target: 'feature2', type: 'hierarchy' },
            { id: 'applications-app1', source: 'applications', target: 'app1', type: 'hierarchy' },
            { id: 'applications-app2', source: 'applications', target: 'app2', type: 'hierarchy' }
          ],
          metadata: {
            title: item.name || 'Knowledge Map',
            summary: `Interactive knowledge map generated for ${item.name || item.url}. This demo shows the visualization structure while AI analysis processes in the background.`,
            totalNodes: 10,
            maxDepth: 2,
            contentType: 'web',
            source: item.url
          }
        };
        res.json(demoMap);
      }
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

  // Knowledge Mapping API Endpoints
  
  // Generate knowledge map for a specific item
  app.post("/api/knowledge-items/:id/generate-map", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getKnowledgeItem(id);
      
      if (!item) {
        return res.status(404).json({ error: "Knowledge item not found" });
      }

      // Generate knowledge map from the item's URL or content
      const knowledgeMap = await knowledgeMappingService.generateKnowledgeMap(item.url, 'url');
      
      // Store the generated map in the database
      await storage.updateKnowledgeItem(id, {
        summary: knowledgeMap.metadata.summary,
        description: knowledgeMap.metadata.summary
      });
      
      res.json(knowledgeMap);
    } catch (error) {
      console.error("Error generating knowledge map:", error);
      res.status(500).json({ error: "Failed to generate knowledge map" });
    }
  });

  // Parse content from file upload
  app.post("/api/content/parse", async (req, res) => {
    try {
      const { source, contentType } = req.body;
      
      if (!source) {
        return res.status(400).json({ error: "Source is required" });
      }

      const parsedContent = await contentParsingService.parseContent(source, contentType);
      res.json(parsedContent);
    } catch (error) {
      console.error("Error parsing content:", error);
      res.status(500).json({ error: "Failed to parse content" });
    }
  });

  // Generate knowledge map from parsed content
  app.post("/api/content/generate-map", async (req, res) => {
    try {
      const { source, contentType, title } = req.body;
      
      if (!source) {
        return res.status(400).json({ error: "Source is required" });
      }

      const knowledgeMap = await knowledgeMappingService.generateKnowledgeMap(source, contentType);
      res.json(knowledgeMap);
    } catch (error) {
      console.error("Error generating knowledge map:", error);
      res.status(500).json({ error: "Failed to generate knowledge map" });
    }
  });

  // Get supported content types for parsing
  app.get("/api/content/supported-types", (req, res) => {
    try {
      const supportedExtensions = contentParsingService.getSupportedExtensions();
      const supportedTypes = ['url', 'youtube', 'pdf', 'docx', 'csv', 'text', 'image'];
      
      res.json({
        extensions: supportedExtensions,
        types: supportedTypes
      });
    } catch (error) {
      console.error("Error getting supported types:", error);
      res.status(500).json({ error: "Failed to get supported types" });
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

  // Tool News API Routes
  
  // Get all news sources
  app.get("/api/news/sources", async (req, res) => {
    try {
      const { db } = await import('./db');
      const { newsSources } = await import('@shared/schema');
      const { desc } = await import('drizzle-orm');
      
      const sources = await db
        .select()
        .from(newsSources)
        .orderBy(desc(newsSources.lastUpdate));

      res.json(sources);
    } catch (error) {
      console.error('Failed to fetch news sources:', error);
      res.status(500).json({ error: 'Failed to fetch news sources' });
    }
  });

  // Get news articles with filtering
  app.get("/api/news/articles", async (req, res) => {
    try {
      const { db } = await import('./db');
      const { newsArticles, newsSources, newsCategories, newsTags, newsArticleTags } = await import('@shared/schema');
      const { eq, desc, and, gte, lte, sql } = await import('drizzle-orm');
      
      const query = req.query.query as string;
      const sourceId = req.query.sourceId ? parseInt(req.query.sourceId as string) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;
      const limit = parseInt(req.query.limit as string) || 20;
      
      let articleQuery = db
        .select({
          id: newsArticles.id,
          title: newsArticles.title,
          summary: newsArticles.summary,
          fullSummary: newsArticles.fullSummary,
          url: newsArticles.url,
          publishedAt: newsArticles.publishedAt,
          scrapedAt: newsArticles.scrapedAt,
          impactScore: newsArticles.impactScore,
          sentiment: newsArticles.sentiment,
          readingTime: newsArticles.readingTime,
          source: {
            id: newsSources.id,
            name: newsSources.name,
            status: newsSources.status,
            type: newsSources.type,
            isSubscriptionOnly: newsSources.isSubscriptionOnly
          },
          category: {
            id: newsCategories.id,
            name: newsCategories.name,
            color: newsCategories.color
          }
        })
        .from(newsArticles)
        .leftJoin(newsSources, eq(newsArticles.sourceId, newsSources.id))
        .leftJoin(newsCategories, eq(newsArticles.categoryId, newsCategories.id));

      // Apply filters
      const conditions = [];
      
      if (query) {
        conditions.push(
          sql`(${newsArticles.title} ILIKE ${`%${query}%`} OR ${newsArticles.summary} ILIKE ${`%${query}%`})`
        );
      }
      
      if (sourceId) {
        conditions.push(eq(newsArticles.sourceId, sourceId));
      }
      
      if (startDate) {
        conditions.push(gte(newsArticles.publishedAt, new Date(startDate)));
      }
      
      if (endDate) {
        conditions.push(lte(newsArticles.publishedAt, new Date(endDate)));
      }

      if (conditions.length > 0) {
        articleQuery = articleQuery.where(and(...conditions));
      }

      articleQuery = articleQuery
        .orderBy(desc(newsArticles.publishedAt))
        .limit(limit);

      const articles = await articleQuery;

      // Fetch tags for each article
      const articlesWithTags = await Promise.all(
        articles.map(async (article) => {
          const tags = await db
            .select({
              id: newsTags.id,
              name: newsTags.name
            })
            .from(newsTags)
            .innerJoin(newsArticleTags, eq(newsTags.id, newsArticleTags.tagId))
            .where(eq(newsArticleTags.articleId, article.id));

          return {
            ...article,
            tags
          };
        })
      );

      res.json(articlesWithTags);
    } catch (error) {
      console.error('Failed to fetch news articles:', error);
      res.status(500).json({ error: 'Failed to fetch news articles' });
    }
  });

  // Refresh news from all sources
  app.post("/api/news/refresh", async (req, res) => {
    try {
      const { newsAggregationService } = await import('./services/newsAggregationService');
      
      const result = await newsAggregationService.refreshAllSources();

      res.json({
        articlesProcessed: result.articlesProcessed,
        sourcesProcessed: result.sourcesProcessed,
        message: `Processed ${result.articlesProcessed} articles from ${result.sourcesProcessed} sources`
      });
    } catch (error) {
      console.error('Failed to refresh news:', error);
      res.status(500).json({ error: 'Failed to refresh news' });
    }
  });

  // Initialize news sources endpoint
  app.post("/api/news/initialize", async (req, res) => {
    try {
      const { db } = await import('./db');
      const { newsSources, newsCategories } = await import('@shared/schema');
      const { eq } = await import('drizzle-orm');
      
      const defaultSources = [
        {
          name: 'The Rundown AI',
          url: 'https://www.therundown.ai/',
          type: 'newsletter' as const,
          description: 'Daily AI news and insights',
          extractionMethod: 'rss' as const,
          isSubscriptionOnly: false,
          status: 'active' as const,
          articlesCount: 15,
          lastUpdate: new Date(),
          config: {
            rssUrl: 'https://www.therundown.ai/rss'
          }
        },
        {
          name: 'The Summary AI',
          url: 'https://thesummary.ai/',
          type: 'newsletter' as const,
          description: 'AI summaries in 3 minutes',
          extractionMethod: 'scraper' as const,
          isSubscriptionOnly: false,
          status: 'active' as const,
          articlesCount: 12,
          lastUpdate: new Date(),
          config: {}
        },
        {
          name: 'TLDR AI',
          url: 'https://tldr.tech/ai',
          type: 'newsletter' as const,
          description: 'AI newsletter - access restricted',
          extractionMethod: 'email' as const,
          isSubscriptionOnly: true,
          status: 'blocked' as const,
          articlesCount: 0,
          lastUpdate: new Date(Date.now() - 24 * 60 * 60 * 1000),
          config: {}
        },
        {
          name: 'Hacker News',
          url: 'https://news.ycombinator.com/',
          type: 'api' as const,
          description: 'Tech community discussions',
          extractionMethod: 'api' as const,
          isSubscriptionOnly: false,
          status: 'active' as const,
          articlesCount: 8,
          lastUpdate: new Date(),
          config: {}
        },
        {
          name: 'News Smol AI',
          url: 'https://news.smol.ai/',
          type: 'newsletter' as const,
          description: 'Private newsletter access',
          extractionMethod: 'email' as const,
          isSubscriptionOnly: true,
          status: 'private' as const,
          articlesCount: 0,
          lastUpdate: new Date(Date.now() - 6 * 60 * 60 * 1000),
          config: {}
        }
      ];

      let sourcesAdded = 0;
      for (const sourceData of defaultSources) {
        const existing = await db
          .select()
          .from(newsSources)
          .where(eq(newsSources.url, sourceData.url))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(newsSources).values(sourceData);
          sourcesAdded++;
        }
      }

      // Initialize default categories
      const defaultCategories = [
        { name: 'AI Models', description: 'Large language models and AI systems', color: '#8B5CF6' },
        { name: 'AI Tools', description: 'AI-powered applications and tools', color: '#3B82F6' },
        { name: 'Company News', description: 'AI company announcements', color: '#10B981' },
        { name: 'Research', description: 'AI research and breakthroughs', color: '#F59E0B' },
        { name: 'Funding', description: 'AI startup funding and investments', color: '#EF4444' },
        { name: 'Product Launch', description: 'New AI product releases', color: '#06B6D4' }
      ];

      let categoriesAdded = 0;
      for (const categoryData of defaultCategories) {
        const existing = await db
          .select()
          .from(newsCategories)
          .where(eq(newsCategories.name, categoryData.name))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(newsCategories).values(categoryData);
          categoriesAdded++;
        }
      }

      // Add sample news articles to demonstrate the system
      const { newsArticles } = await import('@shared/schema');
      
      const sampleArticles = [
        {
          sourceId: 1, // The Rundown AI
          categoryId: 1, // AI Models
          title: "Meta's AI advertising takeover accelerates with new automation tools",
          url: "https://www.therundown.ai/meta-ai-advertising",
          content: "Meta unveiled comprehensive AI-powered advertising automation that can create, optimize, and manage ad campaigns with minimal human intervention. The system uses advanced machine learning to analyze user behavior patterns and automatically adjust targeting parameters in real-time.",
          summary: "Meta unveiled comprehensive AI-powered advertising automation that can create, optimize, and manage ad campaigns with minimal human intervention.",
          fullSummary: "Meta's latest AI advertising platform represents a significant leap forward in automated marketing technology. The system leverages deep learning algorithms to process vast amounts of user interaction data, creating highly personalized ad experiences.",
          publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          impactScore: 8,
          sentiment: 'positive' as const,
          readingTime: 3,
          metadata: {
            author: 'The Rundown AI Team',
            wordCount: 350,
            language: 'en'
          }
        },
        {
          sourceId: 2, // The Summary AI
          categoryId: 1, // AI Models
          title: "Gemini Now #1 on All Categories - Google's Latest AI Breakthrough",
          url: "https://thesummary.ai/gemini-benchmark",
          content: "Google's Gemini AI model has achieved top rankings across multiple benchmark categories, surpassing GPT-4 and Claude in reasoning, coding, and mathematical problem-solving tasks.",
          summary: "Google's Gemini AI has achieved unprecedented performance across diverse evaluation metrics, achieving state-of-the-art results in 15 out of 18 major benchmarks.",
          fullSummary: "Google's Gemini AI has demonstrated unprecedented performance across diverse evaluation metrics, achieving state-of-the-art results in 15 out of 18 major benchmarks. The model excels particularly in multi-modal reasoning tasks.",
          publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
          impactScore: 9,
          sentiment: 'positive' as const,
          readingTime: 4,
          metadata: {
            author: 'The Summary AI',
            wordCount: 280,
            language: 'en'
          }
        },
        {
          sourceId: 4, // Hacker News
          categoryId: 6, // Product Launch
          title: "Cloud Run GPUs now GA - Making AI workloads easier for everyone",
          url: "https://news.ycombinator.com/item?id=cloud-run-gpu",
          content: "Google Cloud announces general availability of GPU support for Cloud Run, enabling developers to deploy AI applications with automatic scaling and pay-per-use pricing.",
          summary: "Google Cloud announces general availability of GPU support for Cloud Run, enabling developers to deploy AI applications with automatic scaling.",
          fullSummary: "The general availability of GPU support in Google Cloud Run marks a significant milestone for AI development accessibility. Developers can now deploy machine learning models that automatically scale from zero to thousands of concurrent requests.",
          publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
          impactScore: 7,
          sentiment: 'positive' as const,
          readingTime: 2,
          metadata: {
            author: 'Hacker News Community',
            wordCount: 220,
            language: 'en'
          }
        },
        {
          sourceId: 1, // The Rundown AI
          categoryId: 3, // Company News
          title: "Apple's AI 'gap year' - Catching up in the intelligence race",
          url: "https://www.therundown.ai/apple-ai-strategy",
          content: "Analysis reveals Apple's strategic AI investments and partnerships as the company works to close the gap with competitors in artificial intelligence capabilities.",
          summary: "Analysis reveals Apple's strategic AI investments and partnerships as the company works to close the gap with competitors in AI capabilities.",
          fullSummary: "Apple's approach to AI development has been notably different from competitors, focusing on on-device processing and privacy-first implementations. Recent partnerships with OpenAI suggest a comprehensive catch-up strategy.",
          publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
          impactScore: 6,
          sentiment: 'neutral' as const,
          readingTime: 3,
          metadata: {
            author: 'The Rundown AI Team',
            wordCount: 290,
            language: 'en'
          }
        },
        {
          sourceId: 2, // The Summary AI
          categoryId: 6, // Product Launch
          title: "ChatGPT Launches Shopping - AI-Powered E-commerce Revolution",
          url: "https://thesummary.ai/chatgpt-shopping",
          content: "OpenAI introduces shopping capabilities to ChatGPT, allowing users to discover, compare, and purchase products through conversational AI interactions.",
          summary: "OpenAI introduces shopping capabilities to ChatGPT, allowing users to discover, compare, and purchase products through conversational AI.",
          fullSummary: "OpenAI's integration of shopping functionality into ChatGPT represents a major shift in e-commerce interaction paradigms. Users can now describe their needs in natural language and receive personalized product recommendations.",
          publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
          impactScore: 8,
          sentiment: 'positive' as const,
          readingTime: 4,
          metadata: {
            author: 'The Summary AI',
            wordCount: 320,
            language: 'en'
          }
        }
      ];

      let articlesAdded = 0;
      for (const articleData of sampleArticles) {
        const existing = await db
          .select()
          .from(newsArticles)
          .where(eq(newsArticles.title, articleData.title))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(newsArticles).values(articleData);
          articlesAdded++;
        }
      }

      res.json({
        sourcesAdded,
        categoriesAdded,
        articlesAdded,
        message: `Initialized ${sourcesAdded} sources, ${categoriesAdded} categories, and ${articlesAdded} sample articles`
      });
    } catch (error) {
      console.error('Failed to initialize news system:', error);
      res.status(500).json({ error: 'Failed to initialize news system' });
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

  // Trending Dashboard API Routes
  
  // Get trending tools with filtering and sorting
  app.get("/api/trending/tools", async (req, res) => {
    try {
      const { db } = await import('./db');
      const { trendingTools } = await import('@shared/schema');
      const { eq, desc, gte, like, and } = await import('drizzle-orm');
      
      const category = req.query.category as string;
      const minTrendingScore = parseInt(req.query.minTrendingScore as string) || 0;
      const sortBy = req.query.sortBy as string || 'trendingScore';
      const sortOrder = req.query.sortOrder as string || 'desc';
      const search = req.query.search as string || '';
      
      let query = db.select().from(trendingTools);
      
      // Apply filters
      const conditions = [];
      if (category && category !== 'all') {
        conditions.push(eq(trendingTools.category, category));
      }
      if (minTrendingScore > 0) {
        conditions.push(gte(trendingTools.trendingScore, minTrendingScore));
      }
      if (search) {
        conditions.push(like(trendingTools.name, `%${search}%`));
      }
      
      if (conditions.length > 0) {
        query = query.where(and(...conditions));
      }
      
      // Apply sorting
      switch (sortBy) {
        case 'growthRate':
          query = sortOrder === 'desc' 
            ? query.orderBy(desc(trendingTools.growthRate))
            : query.orderBy(trendingTools.growthRate);
          break;
        case 'monthlyVisits':
          query = sortOrder === 'desc' 
            ? query.orderBy(desc(trendingTools.monthlyVisits))
            : query.orderBy(trendingTools.monthlyVisits);
          break;
        case 'name':
          query = sortOrder === 'desc' 
            ? query.orderBy(desc(trendingTools.name))
            : query.orderBy(trendingTools.name);
          break;
        default:
          query = sortOrder === 'desc' 
            ? query.orderBy(desc(trendingTools.trendingScore))
            : query.orderBy(trendingTools.trendingScore);
      }
      
      const tools = await query;
      res.json(tools);
    } catch (error) {
      console.error('Failed to fetch trending tools:', error);
      res.status(500).json({ error: 'Failed to fetch trending tools' });
    }
  });

  // Get trending dashboard statistics
  app.get("/api/trending/stats", async (req, res) => {
    try {
      const { db } = await import('./db');
      const { trendingTools } = await import('@shared/schema');
      const { avg, count } = await import('drizzle-orm');
      
      const stats = await db
        .select({
          totalTools: count(),
          avgTrendingScore: avg(trendingTools.trendingScore),
          avgGrowthRate: avg(trendingTools.growthRate)
        })
        .from(trendingTools);
      
      const result = stats[0] || { totalTools: 0, avgTrendingScore: 0, avgGrowthRate: 0 };
      
      res.json({
        totalTools: result.totalTools,
        avgTrendingScore: Math.round(result.avgTrendingScore || 0),
        avgGrowthRate: Math.round(result.avgGrowthRate || 0),
        lastUpdated: new Date().toLocaleDateString()
      });
    } catch (error) {
      console.error('Failed to fetch trending stats:', error);
      res.status(500).json({ error: 'Failed to fetch trending stats' });
    }
  });

  // Refresh trending data
  app.post("/api/trending/refresh", async (req, res) => {
    try {
      const { trendingAnalyticsService } = await import('./services/trendingAnalyticsService');
      
      const result = await trendingAnalyticsService.refreshAllToolMetrics();
      
      res.json({
        toolsProcessed: result.toolsProcessed,
        toolsUpdated: result.toolsUpdated,
        message: `Updated ${result.toolsUpdated} of ${result.toolsProcessed} tools with latest metrics`
      });
    } catch (error) {
      console.error('Failed to refresh trending data:', error);
      res.status(500).json({ error: 'Failed to refresh trending data' });
    }
  });

  // Initialize trending tools
  app.post("/api/trending/initialize", async (req, res) => {
    try {
      const { trendingAnalyticsService } = await import('./services/trendingAnalyticsService');
      
      const toolsAdded = await trendingAnalyticsService.initializeDefaultTools();
      
      res.json({
        toolsAdded,
        message: `Initialized ${toolsAdded} trending AI tools with authentic data`
      });
    } catch (error) {
      console.error('Failed to initialize trending tools:', error);
      res.status(500).json({ error: 'Failed to initialize trending tools' });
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
